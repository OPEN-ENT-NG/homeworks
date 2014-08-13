package fr.wseduc.homeworks.services;

import java.util.ArrayList;
import java.util.List;

import org.entcore.common.mongodb.MongoDbResult;
import org.entcore.common.service.impl.MongoDbCrudService;
import org.entcore.common.user.UserInfos;
import org.vertx.java.core.Handler;
import org.vertx.java.core.json.JsonArray;
import org.vertx.java.core.json.JsonObject;

import com.mongodb.DBObject;
import com.mongodb.QueryBuilder;

import fr.wseduc.mongodb.MongoDb;
import fr.wseduc.mongodb.MongoQueryBuilder;
import fr.wseduc.webutils.Either;

/**
 * MongoDB implementation of the homework notebooks REST service. 
 * Methods are self-explanatory. (CRUD)
 */
public class HomeworksServiceMongoImpl extends MongoDbCrudService implements HomeworksService{

	private final String collection;
	private final MongoDb mongo;

	public HomeworksServiceMongoImpl(final String collection) {
		super(collection);
		this.collection = collection;
		this.mongo = MongoDb.getInstance();
	}

	public void createHomework(UserInfos user, String title, String thumbnail, Handler<Either<String, JsonObject>> handler) {
		JsonObject newHomework = new JsonObject();
		newHomework.putString("title", title);
		newHomework.putString("thumbnail", (thumbnail == null || thumbnail.trim().isEmpty()) ? "" : thumbnail);
		newHomework.putString("trashed", "0");
		
		super.create(newHomework, user, handler);
	}

	public void listHomeworks(UserInfos user, Handler<Either<String, JsonArray>> handler) {	
		List<DBObject> groups = new ArrayList<>();
		groups.add(QueryBuilder.start("userId").is(user.getUserId()).get());
		for (String gpId : user.getProfilGroupsIds()) {
			groups.add(QueryBuilder.start("groupId").is(gpId).get());
		}

		QueryBuilder query = new QueryBuilder().or(
				QueryBuilder.start("owner.userId").is(user.getUserId()).get(),
				QueryBuilder.start("shared").elemMatch(new QueryBuilder().or(groups.toArray(new DBObject[groups.size()])).get()).get());

		JsonObject projection = new JsonObject();
		projection.putNumber("pages", 0).putNumber("created", 0);

		JsonObject sort = new JsonObject().putNumber("modified", -1);

		mongo.find(collection, MongoQueryBuilder.build(query), sort, projection, MongoDbResult.validResultsHandler(handler));
	}
	
	public void getHomework(String id, Handler<Either<String, JsonObject>> handler) {
		mongo.findOne(id, MongoQueryBuilder.build(QueryBuilder.start("owner.userId").is(id)), MongoDbResult.validResultHandler(handler));
	}

	public void updateHomework(String id, String title, String thumbnail, Handler<Either<String, JsonObject>> handler) {
		JsonObject data = new JsonObject();
		data.putString("title", title);
		data.putString("thumbnail", thumbnail == null ? "" : thumbnail);
		
		super.update(id, data, handler);	
	}
	
	public void trashHomework(String id, Handler<Either<String, JsonObject>> handler) {
		JsonObject data = new JsonObject();
		data.putString("trashed", "1");
		
		super.update(id, data, handler);
	}
	
	public void recoverHomework(String id, Handler<Either<String, JsonObject>> handler) {
		JsonObject data = new JsonObject();
		data.putString("trashed", "0");
		
		super.update(id, data, handler);
	}

	public void deleteHomework(String id, Handler<Either<String, JsonObject>> handler) {
		super.delete(id, handler);
	}
	
}
