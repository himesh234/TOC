# Language Analyzer — Regex → NFA/DFA → PDA → Turing Machine

## Overview

This project is a web-based **Theory of Computation visualizer** that demonstrates how a language evolves across computational models. Given a string or pattern, it simulates the input through three levels of language recognition — from Regular Expressions up to Turing Machines — with full step-by-step visual output at each level.

The system also classifies the **language type**, shows **accept/reject decisions**, and lets you interactively step through automata, stack operations, and tape movement.

---

## Features

* Converts **Regex → NFA → DFA** with diagram and transition table
* Simulates **DFA execution** step-by-step with state trace
* Detects **Context-Free Languages** and switches to **CFG / PDA** mode
* Shows **production rules**, **leftmost derivation**, and **stack push/pop operations**
* Simulates a **Turing Machine** with tape, head movement, and transition function δ
* Displays **Accept / Reject** result for every input
* Built-in **preset examples** for quick testing
* Handles edge cases:
  * Non-regular languages (aⁿbⁿ)
  * Palindromes via TM marking
  * Empty strings and epsilon productions
  * Invalid or unrecognized regex patterns

---

## Problem Statement

Build a unified system that accepts a string or pattern as input and walks through all three levels of the Chomsky Hierarchy — Regular, Context-Free, and Recursively Enumerable — demonstrating how each computational model recognizes (or fails to recognize) the given input, with visual proof at every step.

---

## Tech Stack

* HTML5
* CSS3
* Vanilla JavaScript

(No frameworks or external libraries used)

---

## Project Structure

```
language-analyzer/
│── index.html      # Structure and layout
│── style.css       # Styling and theming
│── app.js          # All logic — regex, NFA/DFA, PDA, Turing Machine
```

---

## How to Run

1. Download or clone the project
2. Open `index.html` in any browser
3. Enter a **regex** and a **test string**
4. Select the **language type** (Regular / Context-Free / Turing)
5. Click **"Analyze"**

---

## Example Inputs

### 1. Regular Language — ends with `abb`

```
Regex:  (a|b)*abb
String: aabb
Type:   Regular
```

### 2. Regular Language — `a*b*`

```
Regex:  a*b*
String: aaabbb
Type:   Regular
```

### 3. Context-Free Language — aⁿbⁿ

```
Regex:  aⁿbⁿ
String: aaabbb
Type:   Context-Free
```

### 4. Turing Machine — Palindrome

```
Regex:  palindrome
String: abba
Type:   Turing
```

---

## Sample Output

```
✓ Accepted

① Regular Level
  NFA States:     q0 → q1 → q2 → q3 (accept)
  DFA Table:      Transition table with alphabet {a, b}
  Simulation:     Read 'a': q0→q1 | Read 'b': q1→q2 | Read 'b': q2→q3 → ACCEPT

② Context-Free Level
  Grammar:        S → aSb | ε
  Derivation:     S ⟹ aSb ⟹ aaSbb ⟹ aaabbb
  PDA Stack:      Push A for each 'a', Pop A for each 'b' → Stack empty → ACCEPT

③ Turing Machine Level
  Tape:           ⊢ a b b a ⊣
  Execution:      Mark outermost pair → move inward → repeat → ACCEPT
  δ Function:     State/symbol transition table
```

---

## Concepts Covered

This tool maps directly to standard Theory of Computation units:

**Unit 2 — Regular Languages**
- Regular Expressions
- Non-deterministic Finite Automata (NFA)
- Deterministic Finite Automata (DFA)
- Regex → NFA → DFA conversion
- String acceptance via DFA simulation

**Unit 3 & 4 — Context-Free Languages**
- Context-Free Grammars (CFG)
- Pushdown Automata (PDA)
- Leftmost derivation
- Stack-based string recognition

**Unit 5 — Turing Machines**
- Tape and read/write head model
- State transitions and halting
- Accept / Reject / Loop conditions
- Transition function δ(state, symbol) → (state, symbol, direction)

---

## Limitations

* DFA simulation is **pattern-matched** for known regex forms; arbitrary regex conversion is approximated
* Language classification uses **heuristics**, not formal Pumping Lemma proofs
* TM simulation is **bounded** — infinite loops are not modeled
* CFG analysis detects aⁿbⁿ patterns; arbitrary CFGs use a generic PDA model

---

## Future Enhancements

* Parse tree visualization (SVG-based)
* Full Thompson's construction for NFA from arbitrary regex
* Subset construction algorithm for NFA → DFA
* CYK algorithm for CFG membership testing
* Multi-tape Turing Machine support
* Export simulation steps as PDF

---

## Key Learning Outcomes

* Understanding the Chomsky Hierarchy and language classes
* Practical implementation of NFA/DFA simulation
* Stack-based computation in PDA
* Tape-based computation in Turing Machines
* Connecting formal theory to working code

---

## Author

**Banothu Himesh**

---

## Note

This project focuses on **logic and theory implementation** across all three levels of the Chomsky Hierarchy, making it a complete end-to-end TOC assignment tool — simple in UI, deep in concept.


