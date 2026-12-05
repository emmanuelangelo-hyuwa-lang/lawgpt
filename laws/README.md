`v1.txt`: the real ordinance text, copied verbatim from the official code site. Line 1 = source URL.
`answers.json`: human answers to ambiguity flags, keyed by citation and a keyword from the question, e.g. { "§23.22.170(E)(8) | hazardous": "..." }. Requirement ids change between runs, so keys like "R-30" only fit one run (still accepted).
