package fr.wseduc.homeworks.services;

import org.entcore.common.user.UserInfos;
import org.vertx.java.core.Handler;
import org.vertx.java.core.json.JsonArray;
import org.vertx.java.core.json.JsonObject;

import fr.wseduc.webutils.Either;

/**
 * Generic REST service for homework notebooks backend handling.
 */
public interface HomeworksService {

	//CRUD
	public void createHomework(UserInfos user, String title, String thumbnail, Handler<Either<String, JsonObject>> handler);
	public void getHomework(String id, Handler<Either<String, JsonObject>> handler);
	public void listHomeworks(UserInfos user, Handler<Either<String, JsonArray>> handler);
	public void updateHomework(String id, String title, String thumbnail, Handler<Either<String, JsonObject>> handler);
	public void deleteHomework(String id, Handler<Either<String, JsonObject>> handler);
	
	//TRASHBIN
	public void trashHomework(String id, Handler<Either<String, JsonObject>> handler);
	public void recoverHomework(String id, Handler<Either<String, JsonObject>> handler);
	
}
