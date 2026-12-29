/**
 * Bolt N Nut - Meme Configuration
 * Extensible configuration file for manually adding and managing Malayalam comedy memes.
 * 
 * Required fields per entry:
 * - id: unique identifier
 * - name: descriptive meme name
 * - mediaType: "image" or "video"
 * - src: relative path to media asset (e.g. "assets/memes/filename.jpg" or ".mp4")
 * - triggerEvent: "NUT_FELL" | "OIL_APPLIED" | "SPANNER_CLICKED" | "PULL_ATTEMPT"
 * - caption: English / Manglish caption text
 * - captionMl: Malayalam Unicode caption text (optional/recommended)
 * - enabled: boolean (true to include in selection pool)
 * - weight: selection probability weight (default: 1)
 */

export const MEME_COLLECTION = [
    // --- 1. NUT_FELL TRIGGERS (Nut falls into void under gravity) ---
    {
        id: "nut-fall-01",
        name: "Tight Aakkan Nokki... Loose Aayi!",
        mediaType: "image",
        src: "assets/memes/nut-fall.svg",
        triggerEvent: "NUT_FELL",
        caption: "Tight aakkan nokki, life thanne loose aayi!",
        captionMl: "ടൈറ്റ് ആക്കാൻ നോക്കി, ലൈഫ് തന്നെ ലൂസ് ആയി!",
        enabled: true,
        weight: 2
    },
    {
        id: "nut-fall-02",
        name: "KTU Supply Announced",
        mediaType: "image",
        src: "assets/memes/ktu-supply.svg",
        triggerEvent: "NUT_FELL",
        caption: "Pass aakum ennu vicharichathaa... supply!",
        captionMl: "പാസ്സാകും എന്ന് വിചാരിച്ചതാ... സപ്ലി!",
        enabled: true,
        weight: 2
    },
    {
        id: "nut-fall-03",
        name: "Ayyo Kaiyil Ninnum Nut Poyi!",
        mediaType: "image",
        src: "assets/memes/nut-fall.svg",
        triggerEvent: "NUT_FELL",
        caption: "Ayyo, kaiyil ninnum nut poyi!",
        captionMl: "അയ്യോ, കയ്യിൽ നിന്നും നട്ട് പോയി!",
        enabled: true,
        weight: 1
    },

    // --- 2. OIL_APPLIED TRIGGERS (Lubricant applied to bolt/nut) ---
    {
        id: "oil-reaction-01",
        name: "Lubricant Irony",
        mediaType: "image",
        src: "assets/memes/oil-reaction.svg",
        triggerEvent: "OIL_APPLIED",
        caption: "Entha mone ingane, nammal loose aakkuvallalo!",
        captionMl: "എന്താ മോനേ ഇങ്ങനെ, നമ്മൾ ലൂസ് ആക്കുവല്ലല്ലോ!",
        enabled: true,
        weight: 3
    },
    {
        id: "oil-reaction-02",
        name: "Enna Thechu Ellam Theernnu",
        mediaType: "image",
        src: "assets/memes/oil-reaction.svg",
        triggerEvent: "OIL_APPLIED",
        caption: "Enna thechu, ellam theernnu!",
        captionMl: "എണ്ണ തേച്ചു, എല്ലാം തീർന്നു!",
        enabled: true,
        weight: 1
    },

    // --- 3. SPANNER_CLICKED TRIGGERS (Player clicks 17mm spanner) ---
    {
        id: "spanner-clicked-01",
        name: "Special Offer Inversion",
        mediaType: "image",
        src: "assets/memes/spanner-offer.svg",
        triggerEvent: "SPANNER_CLICKED",
        caption: "50 roopa item 100 roopaykk special offer!",
        captionMl: "50 രൂപ ഐറ്റം 100 രൂപയ്ക്ക് സ്പെഷ്യൽ ഓഫർ!",
        enabled: true,
        weight: 2
    },
    {
        id: "spanner-clicked-02",
        name: "Subscription Required",
        mediaType: "image",
        src: "assets/memes/spanner-offer.svg",
        triggerEvent: "SPANNER_CLICKED",
        caption: "Spanner kitti, pakshe tightening feature separate subscription!",
        captionMl: "സ്പാനർ കിട്ടി, പക്ഷെ ടൈറ്റ് ചെയ്യാൻ വേറെ സബ്സ്ക്രിപ്ഷൻ വേണം!",
        enabled: true,
        weight: 2
    },

    // --- 4. PULL_ATTEMPT TRIGGERS (Player actively struggles to tighten upward) ---
    {
        id: "pull-attempt-01",
        name: "Mechanical Engineering Dedication",
        mediaType: "image",
        src: "assets/memes/pull-struggle.svg",
        triggerEvent: "PULL_ATTEMPT",
        caption: "Ninte dedication sammathikkanam aliya!",
        captionMl: "നിന്റെ ഡെഡിക്കേഷൻ സമ്മതിക്കണം അളിയാ!",
        enabled: true,
        weight: 2
    },
    {
        id: "pull-attempt-02",
        name: "Struggling Tighten",
        mediaType: "image",
        src: "assets/memes/pull-struggle.svg",
        triggerEvent: "PULL_ATTEMPT",
        caption: "Engane irikkunnu mechanical engineering?",
        captionMl: "ഇങ്ങനെ ഇരിക്കുന്നു മെക്കാനിക്കൽ എഞ്ചിനീയറിംഗ്!",
        enabled: true,
        weight: 1
    }
];
