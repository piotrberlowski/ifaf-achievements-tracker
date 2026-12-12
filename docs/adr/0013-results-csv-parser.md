# ADR-0013: Results CSV parser

## Status

Accepted

## Context

`src/lib/import` already reads workbooks through ExcelJS. The ExcelJS CSV reader loads a worksheet. Its default field map turns an ISO date into a `Date`, a numeric token into a number, and the words `true` and `false` into booleans. `parseResultsFile` already awaits the CSV parse.

## Decision

The results CSV is read by the ExcelJS CSV reader already in the app, through the workbook port in `src/lib/import`. The default field map is off. Each field stays the original string, so a date, a membership number, and `true` or `false` are not coerced.

No CSV package is added. Only `src/lib/import` imports ExcelJS.

`parseResultsCsv` returns `Promise<ResultsParse>` because `parseResultsFile` already awaits the parse.

## Consequences

`package.json` is unchanged. The `.xlsx` parser does not read CSV. ADR-0011 still holds: one pending submission, and the results parsers stay in `src/lib/import`.
