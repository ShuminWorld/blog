# Remove IT News Category

## Request

- Remove the existing IT News blog category.
- Move the post titled LLM의 Mixture of Experts(MoE), 큰 모델을 모두 켜지 않는 설계 into the AI category.

## Changes

- Removed IT News from the Astro content schema and category navigation list.
- Updated the MoE post frontmatter to use category AI.
- Updated README, AGENTS, spec, operation docs, and issue-to-blog skill/agent wording so generated news-style posts now target AI instead of a separate news category.
- Preserved the existing it news issue label as an automation trigger, but mapped it to the AI category.

## Impact

- The Playground and category UI no longer expose IT News as a category.
- Existing and future issue-driven technology news drafts use AI as their content category.

## Verification

- npm run test passed: 23 tests.
- npm run lint passed with the existing scripts/issue-to-blog no-console warnings.
- npm run build passed and content sync accepted the updated category schema.
- git grep -n IT News returned no matches.
