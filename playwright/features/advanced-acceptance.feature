@bdd @ui
Feature: ProductFlow 360 delivery acceptance coverage
  These scenarios use the shared BDD world and page locator map so each workflow stays readable and repeatable.

  @uat
  Scenario Outline: PF360-BDD-<id> confirms required business fields for <screen>
    Given an authenticated BDD user opens the "<screen>" screen
    When the user starts a new record on "<screen>"
    Then the module specific fields are visible for "<screen>"

    Examples:
      | id  | screen             |
      | 121 | Defects            |
      | 122 | Requirements       |
      | 123 | Revenue Assurance  |
      | 124 | Billing Validation |
      | 125 | Releases           |
      | 126 | Test Management    |
      | 127 | RTM                |

  @smoke
  Scenario Outline: PF360-BDD-<id> shows the search and filter controls for <screen>
    Given an authenticated BDD user opens the "<screen>" screen
    Then import and search controls are available for "<screen>"

    Examples:
      | id  | screen             |
      | 128 | Defects            |
      | 129 | Requirements       |
      | 130 | Revenue Assurance  |
      | 131 | Billing Validation |
      | 132 | Releases           |
      | 133 | Test Management    |
      | 134 | RTM                |

  @regression
  Scenario Outline: PF360-BDD-<id> offers standard priorities for <screen>
    Given an authenticated BDD user opens the "<screen>" screen
    When the user starts a new record on "<screen>"
    Then the priority selector offers standard delivery priorities

    Examples:
      | id  | screen             |
      | 135 | Defects            |
      | 136 | Requirements       |
      | 137 | Revenue Assurance  |
      | 138 | Billing Validation |
      | 139 | Releases           |
      | 140 | Test Management    |
      | 141 | RTM                |

  @negative
  Scenario Outline: PF360-BDD-<id> returns no results for an unmatched <screen> search
    Given an authenticated BDD user opens the "<screen>" screen
    When the user searches "PF360_ACCEPTANCE_NO_MATCH_<id>" on "<screen>"
    Then the "<screen>" search result list is empty

    Examples:
      | id  | screen             |
      | 142 | Defects            |
      | 143 | Requirements       |
      | 144 | Revenue Assurance  |
      | 145 | Billing Validation |
      | 146 | Releases           |

  @e2e
  Scenario Outline: PF360-BDD-<id> discards an unsaved <screen> draft
    Given an authenticated BDD user opens the "<screen>" screen
    When the user starts a new record on "<screen>"
    And the user cancels the current BDD draft on "<screen>"
    Then the creation editor is closed for "<screen>"

    Examples:
      | id  | screen          |
      | 147 | Defects         |
      | 148 | Requirements    |
      | 149 | Revenue Assurance |
      | 150 | Billing Validation |
      | 151 | Releases        |
      | 152 | Test Management |
      | 153 | RTM             |
