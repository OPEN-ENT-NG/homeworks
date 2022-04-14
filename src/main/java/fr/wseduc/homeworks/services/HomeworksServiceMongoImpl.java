package fr.wseduc.homeworks.services;

import java.util.ArrayList;
import java.util.List;

import io.vertx.core.Future;
import org.entcore.common.mongodb.MongoDbResult;
import org.entcore.common.service.impl.MongoDbCrudService;
import org.entcore.common.user.UserInfos;
import io.vertx.core.Handler;
import io.vertx.core.json.JsonArray;
import io.vertx.core.json.JsonObject;

import com.mongodb.DBObject;
import com.mongodb.QueryBuilder;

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
		data.put("trashed", 0);
		data.put("name", data.getString("title"));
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
		projection.put("data", 0);

		//Useless - data is sorted using angular
		//JsonObject sort = new JsonObject().put("modified", -1);

		mongo.find(collection, MongoQueryBuilder.build(query), new JsonObject(), projection, MongoDbResult.validResultsHandler(handler));
	}

	public void getHomework(String id, Handler<Either<String, JsonObject>> handler) {
		mongo.findOne(collection, MongoQueryBuilder.build(QueryBuilder.start("_id").is(id)), MongoDbResult.validResultHandler(handler));
	}

	public void updateHomework(String id, JsonObject data, Handler<Either<String, JsonObject>> handler) {
		String thumbnail = data.getString("thumbnail");
		data.put("thumbnail", thumbnail == null ? "" : thumbnail);
		if(data.containsKey("title"))
			data.put("name", data.getString("title")).put("modified", MongoDb.now());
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
		data.put("trashed", 0);

		super.update(id, data, handler);
	}

	public void deleteHomework(String id, Handler<Either<String, JsonObject>> handler) {
		super.delete(id, handler);
	}

	public void updateEntry(String id, JsonObject data, Handler<Either<String, JsonObject>> handler) {

		final String date = data.getString("date");
		final String title = data.getString("title");
		final String value = data.getString("value");
		final String entryid = data.getString("entryid");
		final String repeatid = data.getString("repeatid");
		final ArrayList<String> dateArray = new ArrayList<>();
		dateArray.add(date);

		//1st request to initialize the object within the "data" array if the date key is not present

		final QueryBuilder criteriaBuilder = new QueryBuilder();
		criteriaBuilder.put("_id").is(id);
		criteriaBuilder.put("data.date").notIn(dateArray);

		final QueryBuilder entry_query = QueryBuilder.start().put("date").is(date).put("entries").is(new ArrayList<String>());
		final MongoUpdateBuilder modifierBuilder = new MongoUpdateBuilder();
		modifierBuilder.addToSet("data", MongoQueryBuilder.build(entry_query));

		mongo.update(collection, MongoQueryBuilder.build(criteriaBuilder), modifierBuilder.build(),
				MongoDbResult.validResultHandler(event-> {
						if (event.isLeft()) {
							handler.handle(event);
							return;
						}
						//2nd request to check if entry already exists

						final ArrayList<String> entryidArray = new ArrayList<>();
						entryidArray.add(entryid);

						final QueryBuilder criteriaBuilder2 = new QueryBuilder();
						criteriaBuilder2.put("_id").is(id)
								.put("data").elemMatch(QueryBuilder.start("date").is(date)
									.put("entries").elemMatch(QueryBuilder.start("_id").is(entryid).get()).get());

						mongo.findOne(collection, MongoQueryBuilder.build(criteriaBuilder2),
								MongoDbResult.validResultHandler(res -> {
							if (res.isLeft()) {
								handler.handle(res);
								return;
							}
							if (res.right().getValue().size() > 0) {
								// Entry already exists, we must update it

								JsonObject u = new JsonObject();
								JsonObject set = new JsonObject().put("data.$[day].entries.$[entry].title", title)
										.put("data.$[day].entries.$[entry].value", value)
										.put("entriesModified", MongoDb.now())
										.put("modified", MongoDb.now());
								if (repeatid != null) {
									set.put("data.$[day].entries.$[entry].repeatId", repeatid);
								} else {
									u.put("$unset", new JsonObject().put("data.$[day].entries.$[entry].repeatId", ""));
								}
								u.put("$set", set);

								JsonObject jo = new JsonObject()
										.put("update", collection)
										.put("updates", new JsonArray()
												.add(new JsonObject()
														.put("q", new JsonObject().put("_id", id))
														.put("u", u)
														.put("arrayFilters", new JsonArray()
																.add(new JsonObject().put("day.date", date))
																.add(new JsonObject().put("entry._id", entryid)))));

								mongo.command(jo.encode(), MongoDbResult.validResultHandler(handler));
							} else {
								// Else we add it

								JsonObject entry = new JsonObject().put("title", title)
										.put("value", value)
										.put("_id", entryid);
								if (repeatid != null) {
									entry.put("repeatId", repeatid);
								}

								JsonObject jo = new JsonObject()
										.put("update", collection)
										.put("updates", new JsonArray()
												.add(new JsonObject()
														.put("q", new JsonObject().put("_id", id))
														.put("u", new JsonObject()
																.put("$push", new JsonObject()
																		.put("data.$[day].entries", entry))
																.put("$set", new JsonObject()
																		.put("entriesModified", MongoDb.now())
																		.put("modified", MongoDb.now())))
														.put("arrayFilters", new JsonArray()
																.add(new JsonObject().put("day.date", date)))));

								mongo.command(jo.encode(), MongoDbResult.validResultHandler(handler));
							}
						}));

					}));
	}

	@Override
	public void deleteEntry(String id, JsonObject data, Handler<Either<String, JsonObject>> handler) {

		final String date = data.getString("date");
		final String entryid = data.getString("entryid");


		JsonObject jo = new JsonObject()
				.put("update", collection)
				.put("updates", new JsonArray()
						.add(new JsonObject()
								.put("q", new JsonObject().put("_id", id))
								.put("u", new JsonObject()
										.put("$pull", new JsonObject()
												.put("data.$[day].entries", new JsonObject()
														.put("_id", entryid)))
										.put("$set", new JsonObject()
												.put("entriesModified", MongoDb.now())
												.put("modified", MongoDb.now())))
								.put("arrayFilters", new JsonArray()
										.add(new JsonObject().put("day.date", date)))));

		mongo.command(jo.encode(), MongoDbResult.validResultHandler(handler));

	}

	@Override
	public void updateRepeat(String id, JsonObject repeat, Handler<Either<String, JsonObject>> handler) {
		final String repeatId = repeat.getString("id");
		final QueryBuilder criteriaBuilder = new QueryBuilder();
		criteriaBuilder.put("_id").is(id)
				.put("repeats").elemMatch(QueryBuilder.start("id").is(repeatId).get());
		mongo.findOne(collection, MongoQueryBuilder.build(criteriaBuilder),
				MongoDbResult.validResultHandler(res -> {
					if (res.isLeft()) {
						handler.handle(res);
						return;
					}
					final JsonObject jo;
					if (res.right().getValue().size() > 0) {
						// The repeat already exists, we must update it
						jo = new JsonObject()
								.put("update", collection)
								.put("updates", new JsonArray()
										.add(new JsonObject()
												.put("q", new JsonObject().put("_id", id))
												.put("u", new JsonObject()
														.put("$set", new JsonObject()
																.put("repeats.$[repeat]", repeat)))
												.put("arrayFilters", new JsonArray()
														.add(new JsonObject().put("repeat.id", repeatId)))));
					} else {
						// The repeat doesn't exist, we must add it
						jo = new JsonObject()
								.put("update", collection)
								.put("updates", new JsonArray()
										.add(new JsonObject()
												.put("q", new JsonObject().put("_id", id))
												.put("u", new JsonObject()
														.put("$push", new JsonObject()
																.put("repeats", repeat)))));
					}
					mongo.command(jo.encode(), MongoDbResult.validResultHandler(handler));
				}));
	}

	@Override
	public void deleteRepeat(String id, JsonObject data, Handler<Either<String, JsonObject>> handler) {

		final String repeatid = data.getString("repeatid");
		final String entryid = data.getString("entryid");
		final String date = data.getString("date");

		JsonObject jo = new JsonObject()
				.put("update", collection)
				.put("updates", new JsonArray()
						.add(new JsonObject()
								.put("q", new JsonObject().put("_id", id))
								.put("u", new JsonObject()
										.put("$pull", new JsonObject()
												.put("repeats", new JsonObject()
														.put("id", repeatid)))
										.put("$set", new JsonObject()
												.put("entriesModified", MongoDb.now())
												.put("modified", MongoDb.now()))
										.put("$unset", new JsonObject()
												.put("data.$[day].entries.$[entry].repeatId", "")))
								.put("arrayFilters", new JsonArray()
										.add(new JsonObject().put("day.date", date))
										.add(new JsonObject().put("entry._id", entryid)))));

		mongo.command(jo.encode(), MongoDbResult.validResultHandler(handler));

	}

}
