TOPIC = {
    "id": "python-lists", "version": 1, "module": "Python Fundamentals",
    "title": "Lists, indexing and iteration", "difficulty": "beginner", "prerequisites": [],
    "description": "Read values in order and reason about loop boundaries.",
    "objectives": ["Read lists by index", "Distinguish length from the last index", "Trace iteration safely"],
    "sections": [
        {"title": "Read an element", "text": "A list keeps values in order. In nums = [4, 8, 15, 16], nums[0] reads 4."},
        {"title": "Find the boundary", "text": "len(nums) gives 4. The non-negative indices are 0 through 3. Index 4 raises IndexError. Python also accepts -1 for the last element."},
        {"title": "Trace iteration", "text": "range excludes its stop value. Track the last number produced before using it as an index."},
    ],
    "example": [4, 8, 15, 16],
    "questions": [
        {"id": "first", "prompt": "Which index reads the first item?", "choices": [0, 1, 4]},
        {"id": "last", "prompt": "What is the final non-negative index in a four-item list?", "choices": [2, 3, 4]},
        {"id": "empty", "prompt": "How many items does a loop over an empty list visit?", "choices": [0, 1, 4]},
    ],
    "completion": "Answer every knowledge check and pass the submitted practice exercise.",
}
ANSWERS = {
    "first": (0, "The first item is at index 0."),
    "last": (3, "Count four positions from 0 through 3."),
    "empty": (0, "An empty list has no positions to visit."),
}
EXERCISE = {
    "id": "fix-list-traversal", "version": 1, "title": "Fix the list traversal",
    "description": "Print each value from nums exactly once, in order, on its own line. The grader supplies other lists for nums when you submit.",
    "starter": "nums = [4, 8, 15, 16]\n\nfor i in range(len(nums) + 1):\n    print(nums[i])\n",
}
COACHING = {
    "off-by-one": [
        "Trace the four-item example. Which index does the loop try immediately after 3?",
        "Compare the last index visited with the final legal index. How far apart are they?",
        "The stop value is excluded by range. Which position should the loop never try to read?",
    ],
    "syntax": ["Check the reported line. Does the loop have a colon and an indented body?"],
    "unsupported": ["Try expressing your idea with a for loop, list indexing and the operations in the lesson."],
    "output": ["Compare the output line by line. Which values are missing, repeated, or out of order?"],
    "general": ["Trace one iteration. What value does the loop variable hold, and what value reaches print?"],
}
