const CATEGORY_RULES = [
    {
        category: 'Illegal Tree Cutting',
        phrases: [
            { term: 'illegal tree cutting', weight: 6 },
            { term: 'tree cutting', weight: 5 },
            { term: 'cutting tree', weight: 5 },
            { term: 'cutting trees', weight: 5 },
            { term: 'cutting down tree', weight: 5 },
            { term: 'cutting down trees', weight: 5 },
            { term: 'cut trees', weight: 5 },
            { term: 'trees cut', weight: 5 },
            { term: 'tree felling', weight: 5 },
            { term: 'chopped down', weight: 4 },
            { term: 'chopping tree', weight: 5 },
            { term: 'branch cutting', weight: 4 },
            { term: 'branches cut', weight: 4 },
            { term: 'chainsaw', weight: 4 },
            { term: 'deforestation', weight: 4 },
            { term: 'logging', weight: 3 },
            { term: 'stump', weight: 2 },
            { term: 'felling', weight: 3 },
            { term: 'axe', weight: 2 },
            { term: 'tree', weight: 1 },
            { term: 'trees', weight: 1 },
            // Hindi
            { term: 'अवैध वृक्ष कटाई', weight: 6 },
            { term: 'वृक्ष कटाई', weight: 5 },
            { term: 'पेड़ कटाई', weight: 5 },
            { term: 'पेड़ काट', weight: 5 },
            { term: 'पेड़ों की कटाई', weight: 5 },
            { term: 'पेड़ गिरा', weight: 4 },
            { term: 'लकड़ी काट', weight: 4 },
            { term: 'कुल्हाड़ी', weight: 3 },
            { term: 'कटाई', weight: 3 },
            { term: 'पेड़', weight: 1 },
            // Marathi
            { term: 'बेकायदेशीर वृक्षतोड', weight: 6 },
            { term: 'वृक्षतोड', weight: 5 },
            { term: 'वृक्ष तोड', weight: 5 },
            { term: 'झाड तोड', weight: 5 },
            { term: 'झाडे तोड', weight: 5 },
            { term: 'झाडं तोड', weight: 5 },
            { term: 'झाड काप', weight: 5 },
            { term: 'झाडे काप', weight: 5 },
            { term: 'फांद्या तोड', weight: 4 },
            { term: 'झाड', weight: 1 },
            { term: 'झाडे', weight: 1 },
            // Romanized
            { term: 'ped kat', weight: 4 },
            { term: 'ped kaat', weight: 4 },
            { term: 'jhaad tod', weight: 4 },
            { term: 'jhade tod', weight: 4 },
            { term: 'vrikshatod', weight: 5 },
        ],
    },
    {
        category: 'Wildlife Activity',
        phrases: [
            { term: 'wildlife', weight: 5 },
            { term: 'wild animal', weight: 5 },
            { term: 'leopard', weight: 5 },
            { term: 'panther', weight: 5 },
            { term: 'tiger', weight: 5 },
            { term: 'snake', weight: 4 },
            { term: 'python', weight: 4 },
            { term: 'cobra', weight: 4 },
            { term: 'monkey', weight: 4 },
            { term: 'peacock', weight: 4 },
            { term: 'peafowl', weight: 4 },
            { term: 'deer', weight: 4 },
            { term: 'wild boar', weight: 4 },
            { term: 'hyena', weight: 4 },
            { term: 'jackal', weight: 4 },
            { term: 'crocodile', weight: 4 },
            { term: 'injured animal', weight: 5 },
            { term: 'poaching', weight: 5 },
            { term: 'snare', weight: 3 },
            { term: 'animal', weight: 2 },
            { term: 'bird', weight: 2 },
            // Hindi
            { term: 'वन्यजीव', weight: 5 },
            { term: 'तेंदुआ', weight: 5 },
            { term: 'बाघ', weight: 5 },
            { term: 'सांप', weight: 4 },
            { term: 'अजगर', weight: 4 },
            { term: 'नाग', weight: 4 },
            { term: 'बंदर', weight: 4 },
            { term: 'मोर', weight: 3 },
            { term: 'हिरण', weight: 4 },
            { term: 'जंगली जानवर', weight: 5 },
            { term: 'जंगली सुअर', weight: 4 },
            { term: 'लोमड़ी', weight: 4 },
            { term: 'मगरमच्छ', weight: 4 },
            { term: 'घायल जानवर', weight: 5 },
            { term: 'शिकार', weight: 3 },
            { term: 'पक्षी', weight: 2 },
            // Marathi
            { term: 'बिबट्या', weight: 5 },
            { term: 'वाघ', weight: 5 },
            { term: 'साप', weight: 4 },
            { term: 'माकड', weight: 4 },
            { term: 'हरीण', weight: 4 },
            { term: 'हरिण', weight: 4 },
            { term: 'रानडुक्कर', weight: 4 },
            { term: 'कोल्हा', weight: 4 },
            { term: 'मगर', weight: 4 },
            { term: 'जखमी प्राणी', weight: 5 },
            { term: 'जंगली प्राणी', weight: 5 },
            // Romanized
            { term: 'bibtya', weight: 5 },
            { term: 'tendua', weight: 5 },
            { term: 'saap', weight: 4 },
            { term: 'makad', weight: 4 },
            { term: 'bandar', weight: 4 },
        ],
    },
    {
        category: 'Garbage Dumping',
        phrases: [
            { term: 'garbage dumping', weight: 6 },
            { term: 'garbage dump', weight: 6 },
            { term: 'garbage', weight: 5 },
            { term: 'trash', weight: 5 },
            { term: 'rubbish', weight: 5 },
            { term: 'littering', weight: 5 },
            { term: 'litter', weight: 4 },
            { term: 'dumping', weight: 4 },
            { term: 'waste dump', weight: 5 },
            { term: 'plastic waste', weight: 5 },
            { term: 'plastic', weight: 3 },
            { term: 'debris', weight: 4 },
            { term: 'rubble', weight: 4 },
            { term: 'construction waste', weight: 5 },
            { term: 'medical waste', weight: 5 },
            { term: 'e-waste', weight: 5 },
            { term: 'foul smell', weight: 3 },
            { term: 'stink', weight: 3 },
            { term: 'landfill', weight: 4 },
            { term: 'waste', weight: 3 },
            // Hindi
            { term: 'कचरा डंपिंग', weight: 6 },
            { term: 'कचरा फेंक', weight: 5 },
            { term: 'कूड़ा फेंक', weight: 5 },
            { term: 'कचरा', weight: 5 },
            { term: 'कूड़ा', weight: 5 },
            { term: 'गंदगी', weight: 4 },
            { term: 'प्लास्टिक', weight: 3 },
            { term: 'मलबा', weight: 4 },
            { term: 'बदबू', weight: 3 },
            { term: 'अपशिष्ट', weight: 4 },
            // Marathi
            { term: 'कचरा टाक', weight: 5 },
            { term: 'कचरा फेक', weight: 5 },
            { term: 'कचराकुंडी', weight: 5 },
            { term: 'राडारोडा', weight: 5 },
            { term: 'बांधकाम कचरा', weight: 5 },
            { term: 'घाण', weight: 4 },
            { term: 'दुर्गंधी', weight: 3 },
            // Romanized
            { term: 'kachra', weight: 5 },
            { term: 'kuda', weight: 4 },
            { term: 'gandagi', weight: 4 },
            { term: 'ghaan', weight: 4 },
        ],
    },
    {
        category: 'Landslide Risk Zone',
        phrases: [
            { term: 'landslide', weight: 6 },
            { term: 'mudslide', weight: 6 },
            { term: 'rockfall', weight: 5 },
            { term: 'rock fall', weight: 5 },
            { term: 'soil erosion', weight: 5 },
            { term: 'slope collapse', weight: 5 },
            { term: 'hill collapse', weight: 5 },
            { term: 'cliff collapse', weight: 5 },
            { term: 'retaining wall', weight: 4 },
            { term: 'boulder', weight: 4 },
            { term: 'erosion', weight: 3 },
            { term: 'hillside', weight: 2 },
            // Hindi
            { term: 'भूस्खलन', weight: 6 },
            { term: 'चट्टान गिर', weight: 5 },
            { term: 'पत्थर गिर', weight: 5 },
            { term: 'मिट्टी धंस', weight: 5 },
            { term: 'मिट्टी खिसक', weight: 5 },
            { term: 'पहाड़ धंस', weight: 5 },
            { term: 'पहाड़ी खिसक', weight: 5 },
            { term: 'कटाव', weight: 3 },
            // Marathi
            { term: 'दरड कोसळ', weight: 6 },
            { term: 'दरड', weight: 5 },
            { term: 'डोंगर खच', weight: 5 },
            { term: 'माती खच', weight: 5 },
            { term: 'दगड पड', weight: 4 },
            { term: 'खडक कोसळ', weight: 5 },
            { term: 'मातीची धूप', weight: 5 },
            { term: 'संरक्षक भिंत', weight: 4 },
            // Romanized
            { term: 'darad', weight: 5 },
            { term: 'bhuskhalan', weight: 6 },
            { term: 'mitti khisak', weight: 5 },
        ],
    },
    {
        category: 'Forest Fire',
        phrases: [
            { term: 'forest fire', weight: 6 },
            { term: 'wildfire', weight: 6 },
            { term: 'bush fire', weight: 5 },
            { term: 'grass fire', weight: 5 },
            { term: 'fire', weight: 4 },
            { term: 'flames', weight: 4 },
            { term: 'burning', weight: 3 },
            { term: 'blaze', weight: 4 },
            { term: 'arson', weight: 4 },
            { term: 'smoke', weight: 2 },
            // Hindi
            { term: 'जंगल की आग', weight: 6 },
            { term: 'जंगल में आग', weight: 6 },
            { term: 'आग लग', weight: 5 },
            { term: 'आगजनी', weight: 5 },
            { term: 'आग', weight: 4 },
            { term: 'लपट', weight: 4 },
            { term: 'जल रहा', weight: 3 },
            { term: 'जला दिया', weight: 3 },
            { term: 'धुआं', weight: 2 },
            // Marathi
            { term: 'वणवा', weight: 6 },
            { term: 'जंगलात आग', weight: 6 },
            { term: 'जंगलातील आग', weight: 6 },
            { term: 'आग लाग', weight: 5 },
            { term: 'जळत आहे', weight: 3 },
            { term: 'ज्वाला', weight: 4 },
            { term: 'धूर', weight: 2 },
            // Romanized
            { term: 'vanva', weight: 6 },
            { term: 'wanwa', weight: 6 },
            { term: 'aag lag', weight: 5 },
            { term: 'aag', weight: 3 },
        ],
    },
    {
        category: 'Other',
        phrases: [
            { term: 'water pollution', weight: 5 },
            { term: 'air pollution', weight: 5 },
            { term: 'noise pollution', weight: 5 },
            { term: 'pollution', weight: 4 },
            { term: 'sewage', weight: 4 },
            { term: 'drainage', weight: 4 },
            { term: 'chemical', weight: 4 },
            { term: 'oil spill', weight: 4 },
            { term: 'encroachment', weight: 4 },
            { term: 'contamination', weight: 4 },
            { term: 'toxic', weight: 4 },
            // Hindi
            { term: 'प्रदूषण', weight: 4 },
            { term: 'जल प्रदूषण', weight: 5 },
            { term: 'वायु प्रदूषण', weight: 5 },
            { term: 'ध्वनि प्रदूषण', weight: 5 },
            { term: 'सीवेज', weight: 4 },
            { term: 'गंदा पानी', weight: 4 },
            { term: 'रसायन', weight: 4 },
            { term: 'अतिक्रमण', weight: 4 },
            { term: 'जहरीला', weight: 4 },
            // Marathi
            { term: 'जल प्रदूषण', weight: 5 },
            { term: 'हवा प्रदूषण', weight: 5 },
            { term: 'ध्वनी प्रदूषण', weight: 5 },
            { term: 'सांडपाणी', weight: 4 },
            { term: 'अतिक्रमण', weight: 4 },
            { term: 'विषारी', weight: 4 },
            // Romanized
            { term: 'pradushan', weight: 4 },
            { term: 'sandpani', weight: 4 },
            { term: 'atikraman', weight: 4 },
        ],
    },
];

function isAsciiWord(term) {
    return /^[a-z0-9\s-]+$/i.test(term);
}

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesTerm(normalizedText, term) {
    if (!isAsciiWord(term)) {
        return normalizedText.includes(term);
    }
    const pattern = new RegExp(`\\b${escapeRegex(term)}\\b`, 'i');
    return pattern.test(normalizedText);
}

/**
 * Classifies an environmental issue description (English, Hindi, or Marathi)
 * into one of the canonical BioWatch report categories.
 * Returns null when no category signal is found yet.
 */
export function detectCategoryFromDescription(description) {
    const normalized = (description || '').trim().toLowerCase();
    if (normalized.length < 3) {
        return null;
    }

    let bestCategory = null;
    let bestScore = 0;

    for (const rule of CATEGORY_RULES) {
        let score = 0;
        for (const { term, weight } of rule.phrases) {
            if (matchesTerm(normalized, term)) {
                score += weight;
            }
        }
        if (score > bestScore) {
            bestScore = score;
            bestCategory = rule.category;
        }
    }

    return bestScore >= 2 ? bestCategory : null;
}
