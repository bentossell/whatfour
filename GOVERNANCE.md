# WhatFour change process

WhatFour is a public specification with an open-source implementation, not a ratified standard. This policy starts with the first public source release. The initial repository steward is [Ben Tossell](https://github.com/bentossell). There is not yet a multi-party council or an independent archive programme. The steward can accept fixes, publish compatible builds and coordinate review. **The steward cannot ratify a new address format alone.**

## Frozen means frozen

An address is the version, ordered words and cell. No valid address, original dictionary order, grammar, tile allocation or grid boundary may silently change. Do not reassign or recycle a version, including after retirement. Continue reading the released v2 and v2g meanings. A change to those meanings needs a different identifier. The website, preferred display, or service operator may change without changing the pin. Forks are welcome under the licences; use a distinct namespace for incompatible mappings. No central API, mutable online registry, key or royalty can be required for resolution.

## How anyone can propose a change

1. Open a [public issue](https://github.com/bentossell/whatfour/issues) or send a pull request following the checklist below. A mirrored text proposal is equally valid: link it from the public log so the record survives moving hosts. Proposals are public, including competing alternatives. Do not post private addresses or user data. Coordinate exploitable security issues privately before publication.
2. Separate compatible implementation fixes and editorial errata from changes to the format. Run conformance tests for every change. A discrepancy between a historical decoder and the prose requires a regression vector, preservation of the old result and a public explanation. Never resolve uncertainty by silently choosing a different place.
3. For format changes publish the rationale, alternatives, compatibility and safety analysis, rights inventory, test vectors, implementation and migration plan for at least 60 days. A substantive revision restarts the review. Record decisions, votes, conflicts and dissent in the decision log below; no private binding votes. Non-conflicted maintainers must review the final text.
4. Ratification requires at least three named maintainers across at least two independent affiliations; no affiliation controls a majority. Require at least three approvals, at least two affiliations and two thirds of all eligible maintainers. Require two independently authored offline implementations passing the same fixtures, a documented route to royalty-free commercial and non-commercial implementations, and two independent archive custodians. Two languages in this repository do not on their own satisfy independent authorship.

## People and continuity

The initial steward can nominate the first panel through the same public nomination process. Open nominations for 30 days. Publish names, affirmative consent, affiliations and conflicts before seating anyone. The initial panel must meet the independence rules and have unanimous consent of its proposed members; subsequent appointments and policy changes require the ratification vote above. Review membership annually. After 90 days of inactivity and two public notices, the remaining panel may nominate a successor.

Without a quorum, freeze new formats. Preserve and mirror existing releases. If a panel fails, two independent custodians and two independent implementer groups may jointly convene a public 60-day reconstitution process, recording evidence of agreement. If no such people exist, no one can claim to ratify a replacement alone. The last published formats remain usable and forkable regardless of governance or domain availability.

See [preservation instructions](docs/preservation.md) for release, verification and recovery. GitHub and the domain are distribution channels, not sources of authority over a saved address.

## Proposal checklist

- Identifier, title, author, date, status, conflicts and affiliations:
- Problem, examples using only public places, alternatives including doing nothing:
- Exact change and affected languages, files, versions and user flows:
- Existing address compatibility, migration and rollback:
- Precision, coverage, accessibility, pronunciation, ordering and failure cases:
- Source provenance, rights, third-party obligations and commercial reuse:
- Reproducible implementations, tests, negative fixtures and hashes:
- Offline restoration, custodian commitments and preservation plan:
- Review dates, revisions, dissent, recusal, votes and decision links:

## Decision log

1. Initial implementation: paired v2 scenes and v2g global addresses. Prefer v2 where covered, otherwise v2g. This records the existing mappings, not a standards vote.
