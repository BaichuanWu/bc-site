# alpha-classification-display Specification

## Purpose
Show saved WQB platform Alpha classifications as compact, hover-explained labels in the Alpha list.

## Requirements

### Requirement: Alpha list shows saved platform classifications compactly
The Alpha list SHALL display each saved `wqbData.classifications` item as a
compact label in the Alpha identity cell, in platform order, with the full
classification name available on hover. Labels SHALL be derived from the name
so that unknown future classifications still display.

#### Scenario: Known multi-word classification
- **WHEN** an Alpha has classification `Single Data Set Alpha`
- **THEN** its identity cell shows the label `SDS`
- **AND** hovering the label exposes `Single Data Set Alpha`

#### Scenario: Single-word classification
- **WHEN** an Alpha has classification `Cluster Alpha`
- **THEN** its identity cell shows the label `Cluster`

#### Scenario: No or unknown classifications
- **WHEN** classifications are an empty list, absent or not a list
- **THEN** no classification label is shown and the cell height is unaffected
- **WHEN** an item lacks a name
- **THEN** its id is used as the label

#### Scenario: Malformed item
- **WHEN** an item is not an object with a non-empty string id
- **THEN** that item is not displayed and the other items still are
