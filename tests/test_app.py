"""Structural and JavaScript syntax checks, using only Python's standard library."""
from html.parser import HTMLParser
from pathlib import Path
import re
import shutil
import subprocess
import unittest

ROOT = Path(__file__).resolve().parents[1]


class Document(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.ids = []
        self.assets = []
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs:
            self.ids.append(attrs['id'])
        if tag == 'script' and 'src' in attrs:
            self.assets.append(attrs['src'])
        if tag == 'link' and attrs.get('rel') == 'stylesheet':
            self.assets.append(attrs['href'])


class AppTests(unittest.TestCase):
    def setUp(self):
        self.document = Document((ROOT / 'index.html').read_text())

    def test_asset_references(self):
        self.assertIn('styles.css', self.document.assets)
        self.assertIn('app.js', self.document.assets)
        for asset in self.document.assets:
            self.assertTrue((ROOT / asset).is_file(), asset)

    def test_unique_dom_ids(self):
        self.assertEqual(len(self.document.ids), len(set(self.document.ids)))

    def test_javascript_dom_ids_exist(self):
        source = (ROOT / 'app.js').read_text()
        referenced = set(re.findall(r"getElementById\(['\"]([^'\"]+)['\"]\)", source))
        referenced.update(re.findall(r"querySelector(?:All)?\(['\"]#([\w-]+)['\"]\)", source))
        self.assertTrue(referenced, 'Expected DOM ID references')
        self.assertFalse(referenced - set(self.document.ids), referenced - set(self.document.ids))

    @unittest.skipUnless(shutil.which('node'), 'Node.js is not installed')
    def test_javascript_syntax(self):
        result = subprocess.run(['node', '--check', str(ROOT / 'app.js')], capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)


if __name__ == '__main__':
    unittest.main()
