package com.swp391.jlpt.practice;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PracticeRulesTests {
    private final LocalDate today = LocalDate.of(2026, 12, 10);

    @Test
    void appliesLeitnerIntervalsWithoutAdvancingAheadOfSchedule() {
        var starter = new PracticeLedger.Mastery(0, null);
        assertEquals(starter, PracticeLedger.next(starter, false, today));
        var first = new PracticeLedger.Mastery(1, today.plusDays(1));
        assertEquals(first, PracticeLedger.next(starter, true, today));
        assertEquals(first, PracticeLedger.next(first, true, today));
        assertEquals(new PracticeLedger.Mastery(2, today.plusDays(3)),
                PracticeLedger.next(first, true, today.plusDays(1)));
        assertEquals(first, PracticeLedger.next(new PracticeLedger.Mastery(5, today.plusDays(7)), false, today));
        assertEquals(new PracticeLedger.Mastery(5, today.plusDays(16)),
                PracticeLedger.next(new PracticeLedger.Mastery(5, today), true, today));
    }

    @Test
    void comparesOrderedStrokesAgainstKanjiVg() {
        var glyph = StrokeTemplate.lookup('あ').orElseThrow();
        assertEquals(3, glyph.paths().size());
        var first = glyph.geometry().get(0);
        var reversed = new ArrayList<>(first);
        Collections.reverse(reversed);
        assertTrue(StrokeTemplate.matches(first, first));
        assertFalse(StrokeTemplate.matches(first, reversed));
        assertFalse(StrokeTemplate.matches(first, glyph.geometry().get(1)));
    }
}
