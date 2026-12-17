"""课程检查点解析回归：python -m unittest discover -s site/scripts -p 'test_quiz_parsing.py'."""
from pathlib import Path
import unittest

from outline_to_json import block, question
from outline import read_file, walk


ROOT = Path(__file__).resolve().parents[2]
ML = ROOT / "机器学习与深度学习基础"


def topic(title, *children):
    return {"title": title, "children": {"attached": list(children)}}


class QuizParsingTest(unittest.TestCase):
    def test_symbol_options_are_choices_not_explanation(self):
        node = topic("❓ （判断）2. 这是错误陈述。",
                     topic("✓. 正确"), topic("✗．错误"),
                     topic("▸ 答案与解析", topic("答案：✗"), topic("解释。")))
        q = question(node)
        self.assertEqual(q["options"], ["正确", "错误"])
        self.assertEqual(q["optionKeys"], ["t", "f"])
        self.assertEqual(q["answer"], "✗")
        self.assertEqual(q["explain"], ["解释。"])

    def test_reverse_judgment_option_order_keeps_the_symbol_keys(self):
        q = question(topic("❓ （判断）题干",
                           topic("✗、错误"), topic("✓. 正确"), topic("答案：正确")))
        self.assertEqual(q["options"], ["错误", "正确"])
        self.assertEqual(q["optionKeys"], ["f", "t"])

    def test_all_authored_judgment_items_are_supported(self):
        count = 0
        for f in ML.glob("*.md"):
            _, root = read_file(f)
            if root is None:
                continue
            for n in walk(root):
                if not n["title"].startswith("❓ （判断）"):
                    continue
                q = question(topic(n["title"], *[
                    topic(c["title"], *(topic(k["title"]) for k in c["children"]))
                    for c in n["children"]
                ]))
                with self.subTest(path=f.name, stem=q["stem"]):
                    self.assertEqual(q["options"], ["正确", "错误"])
                    self.assertEqual(q["optionKeys"], ["t", "f"])
                    self.assertIn(q["answer"], {"✓", "✗", "正确", "错误"})
                count += 1
        self.assertGreater(count, 0)

    def test_prose_question_mark_does_not_turn_into_a_choice_question(self):
        b = block(topic("❓ 明天去哪？"))
        self.assertEqual(b, {"t": "p", "text": "❓ 明天去哪？"})

    def test_open_explanation_is_retained(self):
        q = question(topic("❓ （计算）一加一？",
                           topic("▸ 答案与解析", topic("答案：2"), topic("把两个一相加。"))))
        self.assertEqual(q["options"], [])
        self.assertEqual(q["answer"], "2")
        self.assertEqual(q["explain"], ["把两个一相加。"])

    def test_single_choice_remains_unchanged(self):
        q = question(topic("❓ （单选）题干", topic("A. 第一项"), topic("B. 第二项"), topic("答案：B")))
        self.assertEqual(q["options"], ["第一项", "第二项"])
        self.assertEqual(q["answer"], "B")
        self.assertNotIn("optionKeys", q)


if __name__ == "__main__":
    unittest.main()
