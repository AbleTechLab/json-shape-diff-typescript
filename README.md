# JSON Shape Diff

A strict TypeScript CLI that compares the structure of two JSON documents. It
reports missing paths and incompatible types while treating every array element
as the same wildcard path.

## Run

```bash
npm install
npm run build
node dist/index.js before.json after.json
```

Exit status `0` means the shapes match, `1` means differences were found, and
`2` means the command or input was invalid.

## Test

```bash
npm test
```

## License

MIT
