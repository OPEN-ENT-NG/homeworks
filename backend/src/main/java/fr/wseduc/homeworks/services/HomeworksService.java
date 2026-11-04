package fr.wseduc.homeworks.services;

import fr.wseduc.homeworks.to.EntryStatus;
import io.vertx.core.Future;
import org.entcore.common.user.UserInfos;
import io.vertx.core.Handler;
import io.vertx.core.json.JsonArray;
import io.vertx.core.json.JsonObject;

import fr.wseduc.webutils.Either;

import java.util.List;
import java.util.Optional;

/**
 * Generic REST service for homework notebooks backend handling.
 */
public interface HomeworksService {

	// CRUD
	public void createHomework(UserInfos user, JsonObject data, final Optional<Number> folderId,
			Handler<Either<String, JsonObject>> handler);

	public void getHomework(String id, Handler<Either<String, JsonObject>> handler);

	public void listHomeworks(UserInfos user, Handler<Either<String, JsonArray>> handler);

	public void updateHomework(UserInfos user, String id, JsonObject data, Handler<Either<String, JsonObject>> handler);

	public void updateHomeworkEntries(UserInfos user, String id, JsonObject data,
			Handler<Either<String, JsonObject>> handler);

	public void deleteHomework(UserInfos user, String id, Handler<Either<String, JsonObject>> handler);

	// TRASHBIN
	public void trashHomework(String id, Handler<Either<String, JsonObject>> handler);

	public void recoverHomework(String id, Handler<Either<String, JsonObject>> handler);

	// ENTRIES
	public void updateEntry(String id, JsonObject data, Handler<Either<String, JsonObject>> handler);

	public void deleteEntry(String id, JsonObject data, Handler<Either<String, JsonObject>> handler);

	Future<List<EntryStatus>> getEntriesStatus(String homeworkId, String entryId, String repeatId, UserInfos user,
											   JsonArray relatives);

	Future<JsonObject> updateEntryStatus(EntryId id, UserInfos user, boolean finished);

	Future<Void> deleteEntryStatus(EntryStatusFilter filter);

	// REPEATS
	void deleteRepeat(String id, JsonObject data, Handler<Either<String, JsonObject>> handler);

	void updateRepeat(String id, JsonObject repeat, Handler<Either<String, JsonObject>> handler);

	class EntryId {
		final String homeworkId;
		final String entryId;

		public EntryId(String homeworkId, String entryId) {
			this.homeworkId = homeworkId;
			this.entryId = entryId;
		}
	}

	class EntryStatusFilter {
		final String homeworkId;
		final Optional<String> entryId;
		final Optional<String> repeatId;

		public EntryStatusFilter(String homeworkId) {
			this(homeworkId, null);
		}

		public EntryStatusFilter(String homeworkId, String entryId) {
			this(homeworkId, entryId, null);
		}

		public EntryStatusFilter(String homeworkId, String entryId, String repeatId) {
			this.homeworkId = homeworkId;
			this.entryId = Optional.ofNullable(entryId);
			this.repeatId = Optional.ofNullable(repeatId);
		}
	}
}
