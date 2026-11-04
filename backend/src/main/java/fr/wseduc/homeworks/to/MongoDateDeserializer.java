package fr.wseduc.homeworks.to;

import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.JsonDeserializer;
import com.fasterxml.jackson.databind.JsonMappingException;
import com.fasterxml.jackson.databind.JsonNode;
import java.io.IOException;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.Collections;
import java.util.Map;

public class MongoDateDeserializer extends JsonDeserializer<Map<String, Long>> {
    @Override
    public Map<String, Long> deserialize(JsonParser parser, DeserializationContext context) throws IOException {
        final JsonNode node = parser.getCodec().readTree(parser);
        if (!node.isObject()) {
            throw JsonMappingException.from(parser, "Expected a MongoDB date object containing $date");
        }
        final JsonNode date = node.get("$date");
        if (date == null || date.isNull()) {
            return null;
        }
        if (date.isIntegralNumber() && date.canConvertToLong()) {
            return Collections.singletonMap("$date", date.longValue());
        }
        if (date.isTextual()) {
            try {
                final long timestamp = OffsetDateTime.parse(date.textValue()).toInstant().toEpochMilli();
                return Collections.singletonMap("$date", timestamp);
            } catch (DateTimeParseException exception) {
                throw JsonMappingException.from(parser, "Expected an ISO timestamp in $date", exception);
            }
        }
        throw JsonMappingException.from(parser, "Expected epoch milliseconds or an ISO timestamp in $date");
    }
}