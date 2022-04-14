package fr.wseduc.homeworks.services;

import org.entcore.common.user.UserInfos;
import io.vertx.core.Handler;
import io.vertx.core.json.JsonArray;
import io.vertx.core.json.JsonObject;

import fr.wseduc.webutils.Either;

/**
 * Generic REST service for homework notebooks backend handling.
 */
public interface HomeworksService {

	//CRUD
	public void createHomework(UserInfos user, JsonObject data, Handler<Either<String, JsonObject>> handler);
	public void getHomework(String id, Handler<Either<String, JsonObject>> handler);
	public void listHomeworks(UserInfos user, Handler<Either<String, JsonArray>> handler);
	public void updateHomework(String id, JsonObject data, Handler<Either<String, JsonObject>> handler);
	public void deleteHomework(String id, Handler<Either<String, JsonObject>> handler);
	
	//TRASHBIN
	public void trashHomework(String id, Handler<Either<String, JsonObject>> handler);
	public void recoverHomework(String id, Handler<Either<String, JsonObject>> handler);
	
	//ENTRIES
	public void updateEntry(String id, JsonObject data, Handler<Either<String, JsonObject>> handler);
	public void deleteEntry(String id, JsonObject data, Handler<Either<String, JsonObject>> handler);

	//REPEATS
	void deleteRepeat(String id, JsonObject data, Handler<Either<String, JsonObject>> handler);
	void updateRepeat(String id, JsonObject repeat, Handler<Either<String, JsonObject>> handler);

}
