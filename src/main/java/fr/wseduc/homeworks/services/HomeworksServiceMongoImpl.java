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
import com.mongodb.util.JSON;

import fr.wseduc.mongodb.MongoDb;
import fr.wseduc.mongodb.MongoQueryBuilder;
import fr.wseduc.mongodb.MongoUpdateBuilder;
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

	public void createHomework(UserInfos user, JsonObject data, Handler<Either<String, JsonObject>> handler) {
		data.putNumber("trashed", 0);
		data.putString("name", data.getString("title"));
		super.create(data, user, handler);
	}

	public void listHomeworks(UserInfos user, Handler<Either<String, JsonArray>> handler) {
		List<DBObject> groups = new ArrayList<>();
		groups.add(QueryBuilder.start("userId").is(user.getUserId()).get());
		for (String gpId : user.getGroupsIds()) {
			groups.add(QueryBuilder.start("groupId").is(gpId).get());
		}

		QueryBuilder query = new QueryBuilder().or(
				QueryBuilder.start("owner.userId").is(user.getUserId()).get(),
				QueryBuilder.start("shared").elemMatch(new QueryBuilder().or(groups.toArray(new DBObject[groups.size()])).get()).get());

		JsonObject projection = new JsonObject();
		projection.putNumber("data", 0);

		//Useless - data is sorted using angular
		//JsonObject sort = new JsonObject().putNumber("modified", -1);

		mongo.find(collection, MongoQueryBuilder.build(query), new JsonObject(), projection, MongoDbResult.validResultsHandler(handler));
	}

	public void getHomework(String id, Handler<Either<String, JsonObject>> handler) {
		mongo.findOne(collection, MongoQueryBuilder.build(QueryBuilder.start("_id").is(id)), MongoDbResult.validResultHandler(handler));
	}

	public void updateHomework(String id, JsonObject data, Handler<Either<String, JsonObject>> handler) {
		String thumbnail = data.getString("thumbnail");
		data.putString("thumbnail", thumbnail == null ? "" : thumbnail);
		if(data.containsField("title"))
			data.putString("name", data.getString("title"));
		super.update(id, data, handler);
	}

	public void trashHomework(String id, Handler<Either<String, JsonObject>> handler) {
		QueryBuilder query = QueryBuilder.start("_id").is(id);
		MongoUpdateBuilder modifier = new MongoUpdateBuilder();
		modifier.set("trashed", 1)
				.set("modified", MongoDb.now())
				.unset("shared");

		mongo.update(collection, MongoQueryBuilder.build(query), modifier.build(), MongoDbResult.validActionResultHandler(handler));
		//super.update(id, data, handler);
	}

	public void recoverHomework(String id, Handler<Either<String, JsonObject>> handler) {
		JsonObject data = new JsonObject();
		data.putNumber("trashed", 0);

		super.update(id, data, handler);
	}

	public void deleteHomework(String id, Handler<Either<String, JsonObject>> handler) {
		super.delete(id, handler);
	}

	public void updateEntries(final String id, final JsonObject data, final Handler<Either<String, JsonObject>> handler) {
		final String date = data.getString("date");
		final ArrayList<String> dateArray = new ArrayList<String>();
		final ArrayList<DBObject> entriesArray = new ArrayList<DBObject>();

		dateArray.add(date);
		for(Object obj : data.getArray("entries")) {
			entriesArray.add((DBObject) JSON.parse(obj.toString()));
		}

		//1st request to initialize the object within the "data" array if the date key is not present

		final QueryBuilder criteriaBuilder = new QueryBuilder();
		criteriaBuilder.put("_id").is(id);
		criteriaBuilder.put("data.date").notIn(dateArray);

		final QueryBuilder entry_query = QueryBuilder.start().put("date").is(date).put("entries").is(new ArrayList<String>());
		final MongoUpdateBuilder modifierBuilder = new MongoUpdateBuilder();
		modifierBuilder
			.set("entriedModified", MongoDb.now())
			.addToSet("data", MongoQueryBuilder.build(entry_query));

		mongo.update(collection, MongoQueryBuilder.build(criteriaBuilder), modifierBuilder.build(),
				MongoDbResult.validResultHandler(new Handler<Either<String,JsonObject>>() {
			public void handle(Either<String, JsonObject> event) {
				if(event.isLeft()){
					handler.handle(event);
					return;
				}

				//2nd request to update the entries

				QueryBuilder criteriaBuilder = new QueryBuilder();
				criteriaBuilder.put("_id").is(id);
				criteriaBuilder.put("data.date").is(date);

				QueryBuilder modifierBuilder = new QueryBuilder();
				modifierBuilder.put("$set").is(QueryBuilder.start().put("data.$.entries").is(entriesArray).get());

				mongo.update(collection, MongoQueryBuilder.build(criteriaBuilder), MongoQueryBuilder.build(modifierBuilder), MongoDbResult.validResultHandler(handler));
			}
		}));
	}

}
