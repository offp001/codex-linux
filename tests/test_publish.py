from pathlib import Path
import importlib.util
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("publication", Path(__file__).resolve().parents[1] / 'packaging/publish.py')
pub = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pub)


class PublicationTest(unittest.TestCase):
    def test_publish_and_republish(self):
        with tempfile.TemporaryDirectory(dir=Path.cwd()) as folder:
            root=Path(folder)
            src=root/'candidate'
            target=root/'app.bin'
            src.write_bytes(b'one')
            pub.publish(src,target)
            before=pub.snapshot(target)
            pub.publish(src,target)
            self.assertEqual(before,pub.snapshot(target))
            self.assertFalse((root/'backup').exists())
            src.write_bytes(b'two')
            pub.publish(src,target)
            self.assertEqual(target.read_bytes(),b'two')
            saved=list((root/'backup').glob('app_*.bin'))
            self.assertEqual(len(saved),1)
            self.assertEqual(saved[0].read_bytes(),b'one')
            self.assertRegex(saved[0].name,r'^app_\d+\.bin$')
            target.unlink()
            target.symlink_to(src)
            with self.assertRaises(ValueError):
                pub.publish(src,target)

if __name__=='__main__':
    unittest.main()
