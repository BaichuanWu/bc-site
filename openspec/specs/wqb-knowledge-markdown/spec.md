# wqb-knowledge-markdown Specification

## Purpose
Present saved WQB knowledge reports as readable Markdown documents across desktop and narrow viewports while retaining safe rendering and versioned API access.

## Requirements

### Requirement: Knowledge Markdown has visible document structure

Knowledge detail content SHALL distinguish heading levels, paragraph spacing, ordered and unordered list markers, block quotes, emphasis, links, horizontal rules, inline code, fenced code and GFM table cells in light and dark themes. GFM task lists and authored table alignment SHALL remain supported.

#### Scenario: Open a research report

- **WHEN** a user opens a knowledge report containing headings, lists, quotes, code and a comparison table
- **THEN** the document shows readable hierarchy, list markers, code formatting, and table headers and cell boundaries
- **AND** Markdown presentation does not change the knowledge identity, content pagination, history pagination, or API request contract

#### Scenario: Switch color theme

- **WHEN** a user reads the report in light or dark mode
- **THEN** text, code, table borders and quote styling remain legible against the current theme

### Requirement: Wide report content remains contained

Wide tables and fenced code SHALL scroll horizontally inside the report without expanding the page. Code whitespace SHALL be preserved and long inline tokens SHALL wrap to fit the text column. Scrollable content SHALL be reachable by keyboard.

#### Scenario: Read a report on a narrow screen

- **WHEN** the report contains a wide table or a long code line on a narrow viewport
- **THEN** the user can scroll that content horizontally without page-level horizontal overflow
- **AND** headings, paragraphs and navigation remain within the available width

### Requirement: Saved content retains safe Markdown rendering

Saved Markdown SHALL keep raw HTML inert and reject executable link protocols while preserving ordinary HTTPS links.

#### Scenario: Saved content contains executable HTML or links

- **WHEN** saved content includes scripts, frames, event handlers or JavaScript links
- **THEN** rendering does not create executable elements or usable JavaScript links
- **AND** ordinary HTTPS links remain usable
