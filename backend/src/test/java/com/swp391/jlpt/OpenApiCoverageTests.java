package com.swp391.jlpt;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.ClassPathScanningCandidateComponentProvider;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.core.env.StandardEnvironment;
import org.springframework.core.type.filter.AnnotationTypeFilter;
import org.springframework.http.server.PathContainer;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.pattern.PathPatternParser;
import org.yaml.snakeyaml.Yaml;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class OpenApiCoverageTests {
    private static final Set<String> VERBS = Set.of("GET", "POST", "PUT", "PATCH", "DELETE");

    @Test
    void everyControllerMappingAndContractOperationHasAMatch() throws Exception {
        List<Endpoint> documented;
        try (var file = getClass().getResourceAsStream("/static/api-docs/openapi.yaml")) {
            Map<?, ?> spec = new Yaml().load(file);
            Map<?, ?> paths = (Map<?, ?>) spec.get("paths");
            documented = paths.entrySet().stream().flatMap(path ->
                    ((Map<?, ?>) path.getValue()).keySet().stream().map(Object::toString)
                    .map(verb -> verb.toUpperCase(Locale.ROOT)).filter(VERBS::contains)
                    .map(verb -> new Endpoint(verb, path.getKey().toString()))).toList();
        }
        var env = new StandardEnvironment();
        env.setActiveProfiles("platform");
        var scanner = new ClassPathScanningCandidateComponentProvider(false, env);
        scanner.addIncludeFilter(new AnnotationTypeFilter(RestController.class));
        var controllers = scanner.findCandidateComponents("com.swp391.jlpt");
        var implementations = new java.util.ArrayList<Endpoint>();
        for (var controller : controllers) {
            Class<?> owner = Class.forName(controller.getBeanClassName());
            RequestMapping base = AnnotatedElementUtils.findMergedAnnotation(owner, RequestMapping.class);
            String[] prefixes = base == null || base.path().length == 0 ? new String[]{""} : base.path();
            for (var method : owner.getDeclaredMethods()) {
                RequestMapping route = AnnotatedElementUtils.findMergedAnnotation(method, RequestMapping.class);
                if (route == null) {
                    continue;
                }
                String[] paths = route.path().length == 0 ? new String[]{""} : route.path();
                for (String prefix : prefixes) {
                    for (String path : paths) {
                        Arrays.stream(route.method()).map(Enum::name)
                                .forEach(verb -> implementations.add(new Endpoint(verb, prefix + path)));
                    }
                }
            }
        }
        assertFalse(implementations.isEmpty());
        for (Endpoint implementation : implementations) {
            assertTrue(documented.stream().anyMatch(implementation::matches),
                    () -> "Endpoint missing from OpenAPI: " + implementation);
        }
        for (Endpoint description : documented) {
            assertTrue(implementations.stream().anyMatch(endpoint -> endpoint.matches(description)),
                    () -> "OpenAPI endpoint has no implementation: " + description);
        }
    }

    private record Endpoint(String verb, String path) {
        boolean matches(Endpoint documented) {
            String sample = documented.path.replaceAll("\\{[^}]+}", "123");
            return verb.equals(documented.verb) && PathPatternParser.defaultInstance.parse(path)
                    .matches(PathContainer.parsePath(sample));
        }
    }
}
