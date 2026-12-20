"""Regression checks for evidence integrity and public-information boundaries."""
import copy, json, re, struct, unittest, zlib
from unittest.mock import patch
import validate
from build import strip_metadata

class PublicDataChecks(unittest.TestCase):
    def setUp(self):
        files=validate.validate_data()['files']+['scripts/public-files.json']
        self.data={f:validate.load(validate.ROOT,f) for f in files}
    def check_invalid(self,change):
        change(self.data)
        with patch.object(validate,'load',side_effect=lambda base,path:copy.deepcopy(self.data[path])):
            with self.assertRaises((ValueError,KeyError)):validate.validate_data()
    def test_unknown_song(self):
        self.check_invalid(lambda d:d['data/concerts-2025.json'][0]['setlist'][0].update(songId='unknown-song'))
    def test_unknown_member(self):
        self.check_invalid(lambda d:d['data/concerts-2025.json'][0]['setlist'][0].update(credits=[{'memberId':'unknown','role':'기타'}]))
    def test_duplicate_entry(self):
        self.check_invalid(lambda d:d['data/concerts-2025.json'][0]['setlist'].append(copy.deepcopy(d['data/concerts-2025.json'][0]['setlist'][0])))
    def test_month_precision_cannot_invent_day(self):
        self.check_invalid(lambda d:d['data/concerts-2025.json'][0].update(date='2025-01-01'))
    def test_upcoming_does_not_confirm_performance(self):
        def confirm_scheduled_song(data):
            concert=next(c for c in data['data/concerts-2026.json'] if c['status']=='cancelled')
            concert['status']='scheduled'
            concert['setlist'][0]['evidenceStatus']='confirmed'
        self.check_invalid(confirm_scheduled_song)
    def test_cancelled_does_not_confirm_performance(self):
        self.check_invalid(lambda d:next(c for c in d['data/concerts-2026.json'] if c['status']=='cancelled')['setlist'][0].update(evidenceStatus='confirmed'))
    def test_real_name_field_not_allowed(self):
        self.check_invalid(lambda d:d['data/members.json'][0].update(realName='private person'))
    def test_public_display_name_must_match_approved_member(self):
        self.check_invalid(lambda d:d['data/members.json'][0].update(displayName=d['data/members.json'][1]['displayName']))
    def test_unreviewed_media_not_allowed(self):
        self.check_invalid(lambda d:d['data/concerts-2025.json'][1]['media'][0].update(reviewed=False))
    def test_document_path_not_allowed(self):
        self.check_invalid(lambda d:d['scripts/public-files.json']['media'].append('2025/private.hwp'))
    def test_original_images_need_explicit_approval(self):
        self.check_invalid(lambda d:d['scripts/public-files.json']['media'].append('2026/포스터/other.png'))
    def test_only_requested_original_posters_are_approved(self):
        paths=validate.approved_files()
        originals=[p for p in paths if p.startswith(('2025/','2026/'))]
        self.assertEqual(sorted(originals),sorted(validate.REVIEWED_POSTERS))
        self.assertFalse(any(p.endswith('.xlsx') for p in paths))
    def test_poem_not_counted_as_song(self):
        self.check_invalid(lambda d:next(e for e in d['data/concerts-2025.json'][1]['setlist'] if e['kind']=='event').update(songId='misty'))
    def test_contact_and_machine_path_detection(self):
        for text in ['private@example.com','010-1234-5678','C:/Users/private/file','D:\\private\\file']:
            with self.assertRaises(ValueError):validate.scan_text(text)
        validate.scan_text('https://www.youtube.com/@dokback-u4l')
    def test_only_authorized_inquiry_email_is_public(self):
        validate.scan_text('공연 문의 · uuincity@naver.com')
        for address in ['private@example.com','uuincity+private@naver.com','xuuincity@naver.com','uuincity@naver.com.example.org']:
            with self.assertRaises(ValueError):validate.scan_text(address)
        with self.assertRaises(ValueError):
            validate.scan_text('uuincity@naver.com private@example.com')
    def test_png_removes_metadata_without_changing_pixels(self):
        def chunk(kind,data):return struct.pack('>I',len(data))+kind+data+struct.pack('>I',zlib.crc32(kind+data)&0xffffffff)
        pixels=zlib.compress(b'\x00\x12\x34\x56')
        header=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',1,1,8,2,0,0,0))
        clean=header+chunk(b'IDAT',pixels)+chunk(b'IEND',b'')
        original=header+chunk(b'tEXt',b'Author\x00Private person')+chunk(b'eXIf',b'private EXIF')+chunk(b'IDAT',pixels)+chunk(b'IEND',b'')
        self.assertEqual(strip_metadata(original,'.png'),clean)
    def test_small_text_colour_contrast(self):
        css=(validate.ROOT/'assets/css/site.css').read_text(encoding='utf-8')
        def colour(name):return re.search(r'--'+name+r':(#[A-Fa-f0-9]{6})',css)[1]
        def luminance(hex_value):
            rgb=[int(hex_value[i:i+2],16)/255 for i in (1,3,5)]
            channels=[c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in rgb]
            return sum(c*w for c,w in zip(channels,[.2126,.7152,.0722]))
        for fg,bg in [('ink','paper'),('muted','paper'),('walnut','card'),('red','paper')]:
            values=sorted([luminance(colour(fg)),luminance(colour(bg))])
            self.assertGreaterEqual((values[1]+.05)/(values[0]+.05),4.5,(fg,bg))
        christmas_block=re.search(r':root\[data-theme="christmas"\]\s*\{([^}]+)\}',css)
        self.assertIsNotNone(christmas_block,'Missing christmas theme variables')
        def xcolour(name):return re.search(r'--'+name+r':(#[A-Fa-f0-9]{6})',christmas_block[1])[1]
        for fg,bg in [('ink','paper'),('muted','paper'),('walnut','card'),('red','paper')]:
            values=sorted([luminance(xcolour(fg)),luminance(xcolour(bg))])
            self.assertGreaterEqual((values[1]+.05)/(values[0]+.05),4.5,('christmas',fg,bg))
    def test_invalid_site_theme_rejected(self):
        self.check_invalid(lambda d:d['data/site.json'].update(theme='halloween'))
    def test_webp_removes_exif_and_xmp_preserving_image_chunks(self):
        def chunk(kind,data):return kind+len(data).to_bytes(4,'little')+data+(b'\0' if len(data)%2 else b'')
        header=bytes([0x0c])+b'\0'*9
        pixels=chunk(b'VP8 ',b'pixel-content')
        payload=b'WEBP'+chunk(b'VP8X',header)+chunk(b'EXIF',b'private GPS')+pixels+chunk(b'XMP ',b'private camera')
        data=b'RIFF'+len(payload).to_bytes(4,'little')+payload
        clean=strip_metadata(data,'.webp')
        expected=b'WEBP'+chunk(b'VP8X',bytes(10))+pixels
        self.assertEqual(clean,b'RIFF'+len(expected).to_bytes(4,'little')+expected)
        with self.assertRaises(ValueError):strip_metadata(data[:-1],'.webp')
    def test_photo_metadata_and_approval_schema(self):
        media=self.data['data/concerts-2026.json'][0]['media'][0]
        media.update(usage='performance-photo',alt='Test scene',caption='Verified context',placement='cover',order=1)
        # Reuse an already allowlisted path in memory; no fixture files are published.
        with patch.object(validate,'load',side_effect=lambda base,path:copy.deepcopy(self.data[path])):
            validate.validate_data()
        for change in [dict(alt=''),dict(reviewed=False),dict(visibility='private'),dict(placement='unknown'),dict(order=float('inf')),dict(width=0)]:
            original=copy.deepcopy(media)
            self.check_invalid(lambda d:d['data/concerts-2026.json'][0]['media'][0].update(change))
            media.clear();media.update(original)
        self.check_invalid(lambda d:d['data/concerts-2026.json'][0].update(moments=[{'path':'invalid'}]))

if __name__=='__main__':unittest.main(verbosity=2)
