package fr.wseduc.homeworks.to;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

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

    @JsonCreator
    public EntryStatus(@JsonProperty("userId") String userId,
                       @JsonProperty("entryId") String entryId,
                       @JsonProperty("homeworkId") String homeworkId,
                       @JsonProperty("finished") boolean finished) {
        this.userId = userId;
        this.entryId = entryId;
        this.homeworkId = homeworkId;
        this.finished = finished;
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
}
