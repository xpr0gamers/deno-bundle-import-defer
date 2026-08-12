# `deno compile --bundle` cannot parse `import defer`

`import defer` ([TC39 stage 3](https://github.com/tc39/proposal-defer-import-eval)) is accepted by the
Deno runtime and by `deno check`, but `deno compile --bundle` fails to parse it. Compiling the very
same file *without* `--bundle` succeeds, which narrows the failure to the bundling step.

## Versions

```
deno 2.9.5 (stable, release, aarch64-apple-darwin)
v8 15.0.245.2-rusty
typescript 6.0.3
```

## Reproduction

```
deno task start                 # works — prints the deferred evaluation happening on first access
deno task check                 # works — exit 0
deno task build-without-bundle  # works — produces dist/repro-plain
deno task build                 # FAILS
```

### Expected

`deno task build` produces `dist/repro-bundled`, like the run without `--bundle` does.

### Actual

```
Warning deno compile --bundle is experimental and may change.
error: Expected "from" but found "*"
    at file:///.../src/main.ts:3:13
error: bundling failed
```

Column 13 is the `*` in `import defer * as deferred from './deferred.ts'`, so the parser appears to
read `defer` as a default-import binding and then rejects the namespace form.

### Runtime output, for contrast

```
1. Program started. The deferred module must NOT be evaluated yet.
2. Touching the namespace now — evaluation happens on this line:
   [deferred.ts was evaluated]
3. value = deferred value
```

The side effect appears after line 2, so evaluation really is deferred to first access.

## Likely cause

`deno compile --bundle` shells out to a downloaded esbuild binary. On this machine that is:

```
~/Library/Caches/deno/dl/esbuild-0.25.5/esbuild-darwin-arm64  ->  0.25.5
```

Running that binary directly reproduces the error without Deno in the picture:

```
$ printf 'import defer * as ns from "./x.js";\nconsole.log(ns);\n' > d.ts
$ esbuild-darwin-arm64 --bundle d.ts --outfile=/dev/null
✘ [ERROR] Expected "from" but found "*"
```

esbuild added `import defer` in **0.25.7** (see its `CHANGELOG-2025.md`, which documents
`import defer * as foo from "<specifier>"` and `import.defer("<specifier>")`). The pinned 0.25.5
predates that by two patch releases, so bumping the bundled esbuild may be all that is needed.

## Why it matters

The syntax passes `deno run` and `deno check`, so the failure only surfaces when producing a
standalone executable — i.e. at release time rather than during development.
