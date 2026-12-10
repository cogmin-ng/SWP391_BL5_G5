package com.swp391.jlpt.practice;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

final class StrokeTemplate {
    private static final double SVG_SIZE = 109;
    private static final Pattern STROKE = Pattern.compile("<path id=\"[^\"]+\" d=\"([^\"]+)\"");
    private static final Pattern NUMBER = Pattern.compile("[-+]?(?:\\d*\\.\\d+|\\d+\\.?\\d*)");
    private static final Pattern KANJIVG_CURVES = Pattern.compile("[Mc0-9+.,\\s-]+");
    private static final ConcurrentHashMap<Integer, Optional<Glyph>> CACHE = new ConcurrentHashMap<>();

    private StrokeTemplate() { }

    static Optional<Glyph> lookup(int codePoint) {
        return CACHE.computeIfAbsent(codePoint, StrokeTemplate::read);
    }

    private static Optional<Glyph> read(int codePoint) {
        String filename = String.format(Locale.ROOT, "/static/kana-strokes/%05x.svg", codePoint);
        try (var resource = StrokeTemplate.class.getResourceAsStream(filename)) {
            if (resource == null) {
                return Optional.empty();
            }
            String svg = new String(resource.readAllBytes(), StandardCharsets.UTF_8);
            List<String> paths = STROKE.matcher(svg).results().map(match -> match.group(1)).toList();
            if (paths.isEmpty() || paths.stream().anyMatch(path -> !KANJIVG_CURVES.matcher(path).matches())) {
                return Optional.empty();
            }
            return Optional.of(new Glyph(paths, paths.stream().map(StrokeTemplate::flatten).toList()));
        } catch (IOException e) {
            throw new IllegalStateException("Cannot read local KanjiVG outline", e);
        }
    }

    private static List<Point> flatten(String path) {
        List<Double> values = NUMBER.matcher(path).results().map(match ->
                Double.parseDouble(match.group()) / SVG_SIZE).toList();
        Point start = new Point(values.get(0), values.get(1));
        List<Point> curve = new ArrayList<>();
        curve.add(start);
        for (int i = 2; i + 5 < values.size(); i += 6) {
            Point control1 = start.shift(values.get(i), values.get(i + 1));
            Point control2 = start.shift(values.get(i + 2), values.get(i + 3));
            Point end = start.shift(values.get(i + 4), values.get(i + 5));
            for (int sample = 1; sample <= 12; sample++) {
                double t = sample / 12.0;
                double a = 1 - t;
                curve.add(new Point(
                        a * a * a * start.x() + 3 * a * a * t * control1.x()
                                + 3 * a * t * t * control2.x() + t * t * t * end.x(),
                        a * a * a * start.y() + 3 * a * a * t * control1.y()
                                + 3 * a * t * t * control2.y() + t * t * t * end.y()));
            }
            start = end;
        }
        return curve;
    }

    static boolean matches(List<Point> expected, List<Point> drawn) {
        if (expected.get(0).distance(drawn.get(0)) > 0.14
                || expected.get(expected.size() - 1).distance(drawn.get(drawn.size() - 1)) > 0.14) {
            return false;
        }
        List<Point> model = resample(expected);
        List<Point> user = resample(drawn);
        double distance = 0;
        for (int i = 0; i < model.size(); i++) {
            distance += model.get(i).distance(user.get(i));
        }
        return distance / model.size() <= 0.095 && length(drawn) >= Math.max(0.015, length(expected) * 0.48)
                && length(drawn) <= length(expected) * 2.25;
    }

    private static double length(List<Point> points) {
        double length = 0;
        for (int i = 1; i < points.size(); i++) {
            length += points.get(i - 1).distance(points.get(i));
        }
        return length;
    }

    private static List<Point> resample(List<Point> points) {
        List<Point> result = new ArrayList<>();
        double total = length(points);
        int segment = 1;
        double previousLength = 0;
        for (int sample = 0; sample < 24; sample++) {
            double target = total * sample / 23;
            Point start = points.get(segment - 1);
            Point end = points.get(segment);
            double segmentLength = start.distance(end);
            while (segment < points.size() - 1 && previousLength + segmentLength < target) {
                previousLength += segmentLength;
                segment++;
                start = points.get(segment - 1);
                end = points.get(segment);
                segmentLength = start.distance(end);
            }
            double share = segmentLength > 0 ? (target - previousLength) / segmentLength : 0;
            result.add(new Point(start.x() + (end.x() - start.x()) * share,
                    start.y() + (end.y() - start.y()) * share));
        }
        return result;
    }

    record Point(double x, double y) {
        Point shift(double offsetX, double offsetY) {
            return new Point(x + offsetX, y + offsetY);
        }

        double distance(Point other) {
            return Math.hypot(x - other.x, y - other.y);
        }
    }

    record Glyph(List<String> paths, List<List<Point>> geometry) { }
}
