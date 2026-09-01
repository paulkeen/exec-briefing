# Executive Briefing — the three commands that matter.
# `make check` is the harness: it is what the agent runs, and what CI runs.

.PHONY: setup dev check lint test typecheck build docs deck clean

setup:            ## install dependencies for both workspaces
	npm install

dev:              ## run the API (:4700) and the UI (:4701) together
	npm run dev

lint:             ## oxlint over server and web
	npm run lint

typecheck:        ## TypeScript, both workspaces (source and tests)
	npm run typecheck

test:             ## the test suite
	npm run test

check: lint typecheck test  ## the whole harness: lint, types, then tests

build:            ## production build of the UI
	npm run build

docs:             ## render docs/*.md as Culture Amp branded .docx (needs python-docx)
	python3 scripts/build-docx.py

deck:             ## rebuild docs/CA-exec-coding.pptx (needs python-pptx)
	python3 scripts/build_deck.py

clean:            ## delete the article cache and build output
	npm run clean
