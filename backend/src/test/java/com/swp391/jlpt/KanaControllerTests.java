package com.swp391.jlpt;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.matchesPattern;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class KanaControllerTests {

    private static final String KANA_PATH = "/api/v1/kana";
    private static final String REQUEST_ID_PATTERN =
            "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

    @Autowired
    private MockMvc mvc;

    @Test
    void returnsHiraganaByDefaultInGroupAndGridOrder() throws Exception {
        mvc.perform(get(KANA_PATH))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.source").value("SEED"))
                .andExpect(jsonPath("$.total").value(104))
                .andExpect(jsonPath("$.items.length()").value(104))
                .andExpect(jsonPath("$.items[0].glyph").value("あ"))
                .andExpect(jsonPath("$.items[1].column").value(2))
                .andExpect(jsonPath("$.items[45].group").value("BASIC"))
                .andExpect(jsonPath("$.items[46].group").value("VOICED"))
                .andExpect(jsonPath("$.items[70].group").value("VOICED"))
                .andExpect(jsonPath("$.items[71].group").value("COMBO"));
    }

    @Test
    void filtersByScriptAndGroup() throws Exception {
        mvc.perform(get(KANA_PATH).param("script", "KATAKANA").param("group", "VOICED"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(25))
                .andExpect(jsonPath("$.items[0].glyph").value("ガ"))
                .andExpect(jsonPath("$.items[0].script").value("KATAKANA"))
                .andExpect(jsonPath("$.items[24].group").value("VOICED"));
    }

    @Test
    void searchesRomajiCaseInsensitivelyAndNormalizesKana() throws Exception {
        mvc.perform(get(KANA_PATH).param("group", "BASIC").param("q", " SHI "))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].glyph").value("し"));

        mvc.perform(get(KANA_PATH).param("q", "か\u3099"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].glyph").value("が"));

        mvc.perform(get(KANA_PATH).param("q", "not-a-kana"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(0))
                .andExpect(jsonPath("$.items").isEmpty());
    }

    @Test
    void returnsKanaDetailsWithAnSvgOnlyWhenItExists() throws Exception {
        mvc.perform(get(KANA_PATH + "/{glyph}", "あ"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.glyph").value("あ"))
                .andExpect(jsonPath("$.strokeUrl").value("/kana-strokes/03042.svg"));

        mvc.perform(get(KANA_PATH + "/{glyph}", "か\u3099"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.glyph").value("が"));

        mvc.perform(get(KANA_PATH + "/{glyph}", "きゃ"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.group").value("COMBO"))
                .andExpect(jsonPath("$.strokeUrl").value(nullValue()));
    }

    @Test
    void returnsTheErrorEnvelopeForFiltersAndMissingKana() throws Exception {
        mvc.perform(get(KANA_PATH).param("script", "LATIN"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error_code").value("INVALID_FILTER"))
                .andExpect(jsonPath("$.message").isNotEmpty())
                .andExpect(jsonPath("$.request_id").value(matchesPattern(REQUEST_ID_PATTERN)));

        mvc.perform(get(KANA_PATH).param("group", "UNKNOWN"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error_code").value("INVALID_FILTER"));

        mvc.perform(get(KANA_PATH).param("q", "あ".repeat(65)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error_code").value("INVALID_FILTER"));

        mvc.perform(get(KANA_PATH + "/{glyph}", "日"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error_code").value("KANA_NOT_FOUND"))
                .andExpect(jsonPath("$.message").isNotEmpty())
                .andExpect(jsonPath("$.request_id").value(matchesPattern(REQUEST_ID_PATTERN)));
    }
}
