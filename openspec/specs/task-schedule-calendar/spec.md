# task-schedule-calendar Specification

## Purpose
Show each scheduled task's calendar and firing time in the time zone its schedule is defined in.

## Requirements

### Requirement: Schedule calendar follows the schedule's time zone
The task board SHALL compute a schedule's calendar days, its ran/missed/upcoming
status and its displayed firing time in the `timezone` returned for that
schedule, and SHALL name that zone in the schedule text.

#### Scenario: Two zones see different calendar days
- **WHEN** a run was created at an instant that falls on different calendar days in two zones
- **THEN** a schedule in each zone places the run on its own zone's day

#### Scenario: A firing has not yet come due
- **WHEN** the current time in the schedule's zone is before today's firing time and no run exists for today
- **THEN** today's cell is "upcoming", not "missed"
