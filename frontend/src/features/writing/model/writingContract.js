/**
 * @typedef {{id:string,passed:boolean,before:Object,after:Object,xp:number,message:string}} WritingResult
 * Provisional frontend UI contract, not approved backend DTO/OpenAPI.
 * Methods: getItem(id) provides SVG paths in a 109 × 109 viewBox.
 * submitWriting({operationId,itemId,kind,mode,strokes,mistakes,usedHint,previousMastery}).
 * Each stroke contains a zero-based characterIndex and ordered {x,y} points in the same viewBox.
 * Async result: ready data or error with {code,message}; loading/busy/retry stay in UI.
 * The demo gateway records local scoring. The draft HTTP test fixture maps strokes to sample DTOs.
 */
