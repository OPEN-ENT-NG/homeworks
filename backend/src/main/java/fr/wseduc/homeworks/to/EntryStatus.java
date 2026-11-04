package fr.wseduc.homeworks.to;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import java.util.Map;

@JsonIgnoreProperties(ignoreUnknown = true)
public class EntryStatus {
    /**
     * User that has setted the status
     */
    private final String userId;
    /**
     * Homework's entry concerned by the status
     */
    private final String entryId;
    /**
     * Id of repeat id for this entry
     */
    private final String homeworkId;
    /**
     * Whether this entry has been finished by the user
     */
    private final boolean finished;
    private final Map<String, Long> modified;
    private final String userName;

    @JsonCreator
    public EntryStatus(@JsonProperty("userId") String userId,
                       @JsonProperty("entryId") String entryId,
                       @JsonProperty("homeworkId") String homeworkId,
                       @JsonProperty("finished") boolean finished,
                       @JsonProperty("modified")
                       @JsonDeserialize(using = MongoDateDeserializer.class) Map<String, Long> modified,
                       @JsonProperty("userName") String userName) {
        this.userId = userId;
        this.entryId = entryId;
        this.homeworkId = homeworkId;
        this.finished = finished;
        this.modified = modified;
        this.userName = userName;
    }

    public String getUserId() {
        return userId;
    }

    public String getEntryId() {
        return entryId;
    }

    public String getHomeworkId() {
        return homeworkId;
    }

    public boolean isFinished() {
        return finished;
    }

    public Map<String, Long> getModified() {
        return modified;
    }

    public String getUserName() {
        return userName;
    }
}
