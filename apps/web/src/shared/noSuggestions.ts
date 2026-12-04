// Slår av skriveforslagene nettleseren selv lager (AI-fullføring i Chrome, forslag i linjen i Safari) i notatfelt.
// Der kunne Enter godta et forslag, så det kom tekst man ikke hadde skrevet, som «[200,2 ms]» etter en ligning.
// Utvidelser som Grammarly bryr seg ikke om dette. `writingsuggestions` mangler i typene til React, derav typen her.
export const noSuggestions = { autoComplete: 'off', writingsuggestions: 'false' } as Record<string, string>
