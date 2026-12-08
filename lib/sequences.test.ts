import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DevotionState } from './devotionState';
import { getPrayers, type Language, type PrayerLanguage } from './prayers';
import { RosaryState } from './rosaryState';

interface Walkable {
    advance(): void;
    isComplete(): boolean;
    getCurrentPrayerText(): string;
}

function walk(state: Walkable): string[] {
    const texts: string[] = [];
    while (!state.isComplete()) {
        texts.push(state.getCurrentPrayerText());
        state.advance();
    }
    return texts;
}

function prayerKeys(texts: string[], prayerLanguage: PrayerLanguage): string[] {
    const prayers = getPrayers(prayerLanguage);
    const keyByText = new Map(Object.entries(prayers).map(([key, text]) => [text, key]));
    return texts.map((text) => keyByText.get(text) ?? 'other');
}

function expectedRosary(language: Language): string[] {
    const decade = ['other', 'ourFather', ...Array<string>(10).fill('hailMary'), 'gloryBe', 'fatimaPrayer'];
    return [
        'signOfCross',
        'apostlesCreed',
        ...(language === 'id' ? ['gloryBe'] : []),
        'ourFather',
        'hailMaryFaith',
        'hailMaryHope',
        'hailMaryCharity',
        'gloryBe',
        ...Array.from({ length: 5 }, () => decade).flat(),
        'hailHolyQueen',
        'rosaryPrayer',
        'signOfCross',
    ];
}

for (const [language, prayerLanguage, steps] of [
    ['en', 'en', 80],
    ['en', 'la', 80],
    ['id', 'id', 81],
    ['id', 'la', 81],
] as const) {
    test(`rosary ${language}/${prayerLanguage} prays ${steps} steps in order`, () => {
        const keys = prayerKeys(walk(new RosaryState('joyful', language, prayerLanguage)), prayerLanguage);
        assert.deepEqual(keys, expectedRosary(language));
        assert.equal(keys.length, steps);
    });
}

test('rosary keeps the current prayer when the language switches mid-prayers', () => {
    const state = new RosaryState('joyful', 'en');
    for (let step = 0; step < 2; step++) state.advance();
    assert.equal(state.getCurrentPrayerText(), getPrayers('en').ourFather);

    state.setLanguage('id');
    state.setPrayerLanguage('id');
    assert.equal(state.getCurrentPrayerText(), getPrayers('id').ourFather);

    state.setLanguage('en');
    state.setPrayerLanguage('en');
    assert.equal(state.getCurrentPrayerText(), getPrayers('en').ourFather);
});

for (const language of ['en', 'id'] as const) {
    test(`77x Our Father ${language} opens with petitions and creed, then 77 Our Fathers, Glory Be, Sign of the Cross`, () => {
        const keys = prayerKeys(walk(new DevotionState('our-father-77', language)), language);
        assert.deepEqual(keys, [
            'signOfCross',
            'other',
            'other',
            'apostlesCreed',
            ...Array<string>(77).fill('ourFather'),
            'gloryBe',
            'signOfCross',
        ]);
    });
}
