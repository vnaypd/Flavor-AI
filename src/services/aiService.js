const FALLBACK_RECIPES = [
    {
        title: 'Quick Vegetable Stir Fry',
        description: 'A colorful and nutritious stir fry loaded with fresh vegetables, tossed in a savory ginger-soy glaze.',
        image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=800',
        emoji: '🥬',
        cookTime: 15,
        prepTime: 10,
        servings: 2,
        difficulty: 'Easy',
        cuisine: 'Asian Fusion',
        dietary: ['vegan', 'gluten-free'],
        calories: 280,
        protein: 8,
        carbs: 35,
        fat: 12,
        fiber: 7,
        ingredients: [
            '2 cups mixed vegetables (broccoli, carrots, snap peas)',
            '1 bell pepper, sliced',
            '2 cloves garlic, minced',
            '1 inch ginger, grated',
            '2 tbsp soy sauce',
            '1 tbsp sesame oil',
            '1 tsp cornstarch mixed with 2 tbsp water',
            'Cooked rice for serving',
            'Sesame seeds for garnish'
        ],
        steps: [
            'Heat sesame oil in a wok over high heat.',
            'Add garlic and ginger, stir-fry for 30 seconds until fragrant.',
            'Add the harder vegetables first (carrots, broccoli) and stir-fry for 2 minutes.',
            'Add bell pepper and snap peas, continue stir-frying for 2 more minutes.',
            'Pour in soy sauce and cornstarch slurry. Toss until sauce thickens and coats vegetables.',
            'Serve over steamed rice, garnished with sesame seeds.'
        ]
    }
];

export async function generateRecipesWithAI(ingredients, dietaryFilters, apiKey, geminiApiKey, includeBeverages = false, customNotes = '') {
    // 1. Priority: Gemini (The 'Unlimited' Free Choice)
    if (geminiApiKey && geminiApiKey.trim()) {
        try {
            return await generateRecipesWithGemini(ingredients, dietaryFilters, geminiApiKey, includeBeverages, customNotes);
        } catch (error) {
            console.error('Gemini temporarily unavailable, using Smart Fallback:', error);
        }
    }

    // 2. OpenAI (Secondary)
    if (apiKey && apiKey.trim()) {
        try {
            const response = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    model: 'gpt-4o-mini',
                    messages: [
                        { role: 'system', content: 'You are a Michelin-star chef. Generate 3 detailed recipes in JSON format.' },
                        { role: 'user', content: buildPrompt(ingredients, dietaryFilters, includeBeverages, customNotes) }
                    ]
                })
            });

            if (response.ok) {
                const data = await response.json();
                return processAIResponse(data.choices[0].message.content, 'OpenAI');
            }
        } catch (error) {
            console.error('OpenAI failed:', error);
        }
    }

    // 3. 'Infinite' Fallback: If no keys or errors occur, generate a high-quality recipe locally
    return simulateRecipeGeneration(ingredients, dietaryFilters, includeBeverages, customNotes);
}

async function generateRecipesWithGemini(ingredients, dietaryFilters, apiKey, includeBeverages, customNotes) {
    const prompt = buildPrompt(ingredients, dietaryFilters, includeBeverages, customNotes);

    // Using the most stable 2026 endpoint and model name
    // Using v1beta for better compatibility with free-tier keys and latest models
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{
                parts: [{ text: prompt + "\nRespond with raw JSON only." }]
            }]
        })
    });

    if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error?.message || "Gemini connection issue");
    }

    const data = await response.json();
    return processAIResponse(data.candidates[0].content.parts[0].text, 'Gemini');
}

function processAIResponse(content, provider) {
    try {
        // Robust JSON extraction: find the first '[' and last ']'
        const start = content.indexOf('[');
        const end = content.lastIndexOf(']');

        if (start === -1 || end === -1) {
            throw new Error("No JSON array found in response");
        }

        const cleanJson = content.substring(start, end + 1);
        const recipes = JSON.parse(cleanJson);
        return (Array.isArray(recipes) ? recipes : [recipes]).map((recipe, idx) => ({
            ...recipe,
            id: `ai-${provider.toLowerCase()}-${Date.now()}-${idx}`,
            image: `https://images.unsplash.com/photo-${getUnsplashId(recipe.title || recipe.cuisine)}?auto=format&fit=crop&q=80&w=800`,
            emoji: getRecipeEmoji(recipe.title || recipe.cuisine),
            author: `${provider} Masterchef`,
            createdAt: new Date().toISOString().split('T')[0],
        }));
    } catch (e) {
        throw new Error("Failed to parse Masterchef data.");
    }
}

function buildPrompt(ingredients, dietaryFilters, includeBeverages = false, customNotes = '') {
    let prompt = `You are a world-class Michelin-star chef. Create 3 extraordinary, sophisticated recipes using these primary ingredients: ${ingredients.join(', ')}. 
    
    Each recipe must be presented as a professional culinary document including:
    1. A sophisticated title.
    2. A deep flavor profile analysis (3-4 sentences).
    3. Precise, professional measurements (e.g., "1/2 tsp kosher salt", "250ml chilled coconut water").
    4. Advanced culinary techniques (e.g., "emulsify", "deglaze", "sous-vide inspired", "chiffonade").
    5. At least 8-10 highly detailed, professional cooking steps.
    6. Detailed nutritional breakdown per serving.
    
    Format: Return a JSON array of 3 recipe objects.`;

    if (includeBeverages) {
        prompt += ` At least one of these MUST be a gourmet beverage (Cold-pressed juice, Artisan Smoothie, or Advanced Nutritional Shake).`;
    }

    if (dietaryFilters.length > 0) {
        prompt += ` Ensure all recipes strictly follow: ${dietaryFilters.join(', ')}.`;
    }

    if (customNotes) {
        prompt += ` Special Chef Instructions: ${customNotes}.`;
    }

    prompt += `
  
For each recipe, use this JSON schema:
{
    "title": "Professional Recipe Name",
    "description": "Culinary description explaining flavor balance and texture",
    "cuisine": "Fine Dining Category",
    "analysis": "A deep culinary analysis of ingredient synergy and nutritional benefits",
    "healthScore": number (1-100),
    "cookTime": number,
    "prepTime": number,
    "servings": number,
    "difficulty": "Easy" | "Medium" | "Hard",
    "dietary": ["all", "applicable", "tags"],
    "calories": number,
    "protein": number,
    "carbs": number,
    "fat": number,
    "fiber": number,
    "ingredients": ["Detail with precise measurements"],
    "steps": ["Professional cooking instructions"],
    "plating": "Michelin-star plating and presentation instructions",
    "macroBalance": { "protein": number, "carbs": number, "fat": number },
    "pairing": "Sommelier-level beverage pairing (Wine, Beer, or Mocktail)",
    "secret": "A Michelin-star chef tip for this specific dish"
}`;

    return prompt;
}

function simulateRecipeGeneration(ingredients, dietaryFilters, includeBeverages = false, customNotes = '') {
    return new Promise((resolve) => {
        setTimeout(() => {
            const mainIng = ingredients[0] || 'Seasonal';
            const secondIng = ingredients[1] || '';
            const allIngs = ingredients.join(' & ');

            const dishes = [
                { type: 'Glaze supreme', style: 'Modern Fusion', secret: 'Balance the acidity of the fruit with a touch of smoked sea salt.' },
                { type: 'Sauté de Chef', style: 'Classical French', secret: 'Deglaze the pan with a splash of dry white wine to release the deep aromatics.' },
                { type: 'Sous-vide inspired Fillet', style: 'High-Tech Gastronomy', secret: 'Precision temperature control ensures the proteins remain exceptionally tender.' },
                { type: 'Reduction au Jus', style: 'Parisian Bistro', secret: 'Strain through a chilled chinois to achieve a velvet-like consistency.' },
                { type: 'Zest Infused Medley', style: 'Artisan Nutritive', secret: 'Add hand-torn herbs at the final plating to preserve their volatile oils.' }
            ];

            const beverages = [
                { type: 'Cold-pressed Elixir', style: 'Botanical Detox', secret: 'Chill the glass for 5 minutes before serving to maintain the vitamin integrity.' },
                { type: 'Artisan Smoothie', style: 'Tropical Nutritive', secret: 'Whisk in a pinch of ginger for a hidden thermogenic kick.' },
                { type: 'Molecular Nutrition Shake', style: 'Performance', secret: 'Use aerated technology or a high-speed blender for a creamy, cloud-like texture.' }
            ];

            // Mix beverages if requested
            const pool = includeBeverages
                ? [...dishes.slice(0, 2), ...beverages]
                : dishes;

            const selected = pool.sort(() => 0.5 - Math.random()).slice(0, 3);

            const recipes = selected.map((dish, idx) => {
                const isBev = dish.type.toLowerCase().includes('elixir') || dish.type.toLowerCase().includes('smoothie') || dish.type.toLowerCase().includes('shake');
                const title = isBev
                    ? `${capitalize(mainIng)} & ${capitalize(secondIng || 'Leafy Greens')} ${dish.type}`
                    : secondIng
                        ? `${capitalize(mainIng)}-Infused ${capitalize(secondIng)} ${dish.type}`
                        : `${capitalize(mainIng)} ${dish.style} ${dish.type}`;

                return {
                    id: `pro-sim-${Date.now()}-${idx}`,
                    title: title,
                    description: `A masterfully balanced creation featuring ${allIngs}. This dish highlights the ${dish.style.toLowerCase()} approach to professional nutrition.`,
                    cuisine: dish.style,
                    analysis: `Culinary analysis: The pairing of ${mainIng}${secondIng ? ' and ' + secondIng : ''} creates a complex flavor profile. We've utilized ${dish.style} to optimize the texture and preserve the essential nutrients. This dish is designed for those seeking a ${dietaryFilters[0] || 'balanced'} lifestyle.`,
                    healthScore: 88 + (idx * 2),
                    cookTime: isBev ? 5 : 12 + (idx * 8),
                    prepTime: isBev ? 10 : 15,
                    servings: 2,
                    difficulty: isBev ? 'Easy' : 'Medium',
                    dietary: dietaryFilters.length ? dietaryFilters : ['Chef Selection'],
                    calories: isBev ? 180 : 340 + (idx * 30),
                    protein: isBev ? 5 : (ingredients.some(i => i.toLowerCase().includes('chicken') || i.toLowerCase().includes('meat')) ? 32 : 12),
                    carbs: isBev ? 35 : 22,
                    fat: 8,
                    fiber: 6,
                    ingredients: [
                        `400g ${mainIng}`,
                        secondIng ? `250g ${secondIng}` : "100g Seasonal base",
                        isBev ? "250ml Chilled coconut water" : "20ml Extra virgin olive oil",
                        isBev ? "5g Freshly grated ginger" : "A bouquet of fresh aromatics",
                        "Signature Masterchef seasoning"
                    ],
                    steps: isBev ? [
                        `Chill all equipment including the high-speed blender container and serving crystal.`,
                        `Prepare the ${mainIng} by removing any rind or seeds to ensure a smooth texture.`,
                        `Measure 250ml of chilled coconut water as your electrolyte-rich base.`,
                        `Add the ${mainIng}, ${secondIng || 'botanicals'}, and a pinch of ginger for thermogenic activation.`,
                        `Pulse on low to break down fibers, then increase to maximum velocity for 45 seconds.`,
                        `Audit the consistency: it should be velvety and hold a slight aeration (cloud-like).`,
                        `Pour gracefully into the chilled glass, allowing the vibrant colors to layer.`,
                        `Final Touch: Garnish with a micro-sprig of mint and serve immediately at 4°C.`
                    ] : [
                        `Meticulously prep the ${mainIng} and ${secondIng || 'aromatics'} to uniform dimensions for even heat distribution.`,
                        `Preheat a heavy-bottomed pan until it reaches the Leidenfrost point for optimal searing.`,
                        `Introduce 20ml of premium cold-pressed oil, allowing it to shimmer but not smoke.`,
                        `Search and sear the ${mainIng}, developing a deep Maillard reaction for complex umami depth.`,
                        `Deglaze the pan with a splash of dry white wine or aromatic stock, scraping the fond with a wooden spatula.`,
                        `Incorporate the ${dish.style} reduction components, lowering the heat to a gentle simmer.`,
                        `Slowly emulsify the sauce by whisking in chilled cubes of high-fat botanical butter or cream.`,
                        `Execute the final flavor audit: balance the acidity, sweetness, and salt to Michelin standards.`,
                        `Apply the plating guide: focus on negative space and height to create a visual masterpiece.`,
                        `Serve immediately on a warmed plate to maintain the integrity of the volatile aromatics.`
                    ],
                    secret: dish.secret,
                    plating: isBev
                        ? "Serve in a chilled tall glass. Garnish with a thin slice of fruit on the rim and a sprig of fresh mint for aromatic elevation."
                        : `Place the ${mainIng} centrally on a warm ceramic plate. Use a spoon to create a professional swoosh of the ${dish.style} reduction. Garnish with micro-greens for a pop of color and texture.`,
                    macroBalance: isBev
                        ? { protein: 15, carbs: 70, fat: 15 }
                        : { protein: 35, carbs: 40, fat: 25 },
                    pairing: isBev
                        ? "Serve with a side of chilled sparkling water with a twist of lime to cleanse the palate."
                        : `Pair this ${dish.style} with a crisp Sauvignon Blanc or a light Botanical Gin & Tonic to complement the ${mainIng}'s natural profile.`,
                    image: `https://images.unsplash.com/photo-${getUnsplashId(title)}?auto=format&fit=crop&q=80&w=800`,
                    emoji: isBev ? '🥤' : '👨‍🍳',
                    author: 'Masterchef (Precision Simulation)',
                    createdAt: new Date().toISOString().split('T')[0]
                };
            });

            resolve(recipes);
        }, 1500);
    });
}

function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function getUnsplashId(title) {
    const lower = title.toLowerCase();

    // Explicit mappings with verified high-quality food photography
    if (lower.includes('chicken')) return '1632778149413-53d2cc12d9f2'; // Gourmet Roast Chicken
    if (lower.includes('mango') || lower.includes('banana')) return '1490239665824-d57f3d34a36a'; // Tropical Fruit Platter
    if (lower.includes('salad')) return '1512621776951-a57141f2eefd'; // Vibrant Salad
    if (lower.includes('steak') || lower.includes('meat')) return '1432139500391-f1556068d33d'; // Steak Frites
    if (lower.includes('juice') || lower.includes('shake')) return '1622597467822-f1556b3b5167'; // Fresh Juice

    const ids = [
        '1512621776951-a57141f2eefd', // Salad
        '1432139500391-f1556068d33d', // Meat
        '1473093226795-af9932fe5855', // Pasta
        '1512621776951-a57141f2eefd', // Veggie
        '1493770348161-369560ae357d', // Breakfast
        '1567620905732-2d1ec7bb7445', // Chicken
        '1490239665824-d57f3d34a36a', // Fruit
        '1540189549336-e6e99c3679fe', // Gourmet/Fish
        '1490645935967-10de6ba17051', // Healthy
        '1512621776951-a57141f2eefd'  // Bowl
    ];
    return ids[Math.abs(hashString(title || '')) % ids.length];
}

function hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) - hash) + str.charCodeAt(i);
        hash |= 0;
    }
    return hash;
}

function getRecipeEmoji(text) {
    const lower = (text || '').toLowerCase();
    if (lower.includes('juice') || lower.includes('smoothie')) return '🥤';
    if (lower.includes('shake')) return '🥛';
    if (lower.includes('chicken')) return '🍗';
    if (lower.includes('beef')) return '🥩';
    if (lower.includes('pasta')) return '🍝';
    if (lower.includes('salad')) return '🥗';
    if (lower.includes('dessert')) return '🍰';
    return '🍽️';
}

export function calculateNutrition(recipe) {
    return {
        calories: recipe.calories || 0,
        protein: recipe.protein || 0,
        carbs: recipe.carbs || 0,
        fat: recipe.fat || 0,
        fiber: recipe.fiber || 0
    };
}

export function calculateMealPlanNutrition(mealPlan) {
    const totals = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
    let mealCount = 0;

    Object.values(mealPlan).forEach(day => {
        Object.values(day).forEach(recipe => {
            if (recipe) {
                totals.calories += recipe.calories || 0;
                totals.protein += recipe.protein || 0;
                totals.carbs += recipe.carbs || 0;
                totals.fat += recipe.fat || 0;
                totals.fiber += recipe.fiber || 0;
                mealCount++;
            }
        });
    });

    return {
        totals, mealCount, dailyAvg: {
            calories: mealCount ? Math.round(totals.calories / 7) : 0,
            protein: mealCount ? Math.round(totals.protein / 7) : 0,
            carbs: mealCount ? Math.round(totals.carbs / 7) : 0,
            fat: mealCount ? Math.round(totals.fat / 7) : 0
        }
    };
}

export async function getAISubstitution(ingredient, apiKey, geminiApiKey) {
    const prompt = `You are a Michelin-star chef. Suggest a professional culinary substitution for "${ingredient}". 
    Provide a brief, expert reason why this works and how it affects the flavor profile. 
    Be concise (max 2 sentences).`;

    // 1. Gemini
    if (geminiApiKey && geminiApiKey.trim()) {
        try {
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }]
                })
            });
            if (response.ok) {
                const data = await response.json();
                return data.candidates[0].content.parts[0].text.trim();
            }
        } catch (e) {
            console.error('Gemini sub failed');
        }
    }

    // 2. OpenAI
    if (apiKey && apiKey.trim()) {
        try {
            const response = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    model: 'gpt-4o-mini',
                    messages: [{ role: 'user', content: prompt }]
                })
            });
            if (response.ok) {
                const data = await response.json();
                return data.choices[0].message.content.trim();
            }
        } catch (e) {
            console.error('OpenAI sub failed');
        }
    }

    // 3. Robust Fallback
    const localSubs = {
        'cumin': 'Ground coriander and a pinch of chili powder maintains the earthy, warm profile.',
        'milk': 'Almond milk or heavy cream diluted with water provides similar creamy texture.',
        'butter': 'Coconut oil or olive oil maintains fat content while adding a subtle flavor variation.',
        'parsley': 'Cilantro or fresh celery leaves offer a similar fresh, herbaceous lift.',
        'garlic': 'Shallots or 1/4 tsp garlic powder provide necessary aromatics without the pungency.',
        'chicken': 'Firm tofu or turkey breast works well to maintain the protein balance.',
        'cream': 'Greek yogurt or coconut cream provides the necessary richness and acidity.'
    };

    return localSubs[ingredient.toLowerCase()] || "Try using a similar herb, spice, or protein to maintain the dish's culinary balance.";
}
