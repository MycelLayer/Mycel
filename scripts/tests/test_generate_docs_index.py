import unittest

from scripts import generate_docs_index as index


class DocsIndexTest(unittest.TestCase):
    def test_project_and_development_sources_in_english_index(self):
        paths = [e.path for e in index.collect_entries() if e.category.key == "project-docs"]
        for path in (
            "docs/project/PROJECT-INTENT.md",
            "docs/project/ROADMAP.md",
            "docs/development/IMPLEMENTATION-CHECKLIST.en.md",
            "docs/development/RUST-WORKSPACE.md",
        ):
            self.assertEqual(paths.count(path), 1, path)
        self.assertFalse(any(path.endswith((".zh-CN.md", ".zh-TW.md")) for path in paths))

    def test_protocol_sources_in_english_index(self):
        paths = [e.path for e in index.collect_entries() if e.category.key == "protocol"]
        for name in ("PROTOCOL.en.md", "WIRE-PROTOCOL.en.md", "SPEC-ISSUES.md"):
            self.assertEqual(paths.count("docs/protocol/" + name), 1, name)
        self.assertFalse(any(path.endswith((".zh-CN.md", ".zh-TW.md")) for path in paths))

    def test_reader_sources_in_english_index(self):
        reader = [e for e in index.collect_entries() if e.category.key == "reader"]
        paths = [entry.path for entry in reader]
        for name in (
            "READER-ROADMAP.en.md", "READER-API.en.md", "READER-ARCHITECTURE.en.md",
            "READER-CORE-API-AUDIT.en.md", "DAODEJING-01.en.md", "ACCEPTANCE.en.md",
        ):
            self.assertEqual(paths.count("docs/reader/" + name), 1, name)
        self.assertTrue(all(entry.language in {"default", "en"} for entry in reader))
        roadmap = next(e for e in reader if e.path == "docs/reader/READER-ROADMAP.en.md")
        self.assertNotIn("繁體中文", roadmap.summary)

    def test_profiles_in_english_index(self):
        profiles = [e for e in index.collect_entries() if e.category.key == "profiles"]
        for name in ("fund-auto-disbursement", "mycel-over-tor"):
            path = f"docs/profiles/PROFILE.{name}-v0.1.en.md"
            self.assertEqual([e.path for e in profiles].count(path), 1, path)
        self.assertTrue(all(e.language in {"default", "en"} for e in profiles))

    def test_blog_and_document_links_survive_generation(self):
        entries = index.collect_entries()
        html = index.render_page(entries)
        self.assertIn('href="/Mycel/blog/">Blog</a>', html)
        self.assertIn('href="/Mycel/blog/">Visit Blog</a>', html)
        for entry in entries:
            self.assertTrue((index.ROOT / entry.path).is_file(), entry.path)
            # Navigation also links to the README. Count only document cards.
            link = f'href="{index.GITHUB_BLOB_BASE}{entry.path}">Open Markdown</a>'
            self.assertEqual(html.count(link), 1, entry.path)
