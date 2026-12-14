// Tests d'intégration sur une base MongoDB temporaire en mémoire (mongodb-memory-server).
// Ne touche jamais la vraie base : MONGODB_URI n'est pas utilisée.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { MongoMemoryServer } = require("mongodb-memory-server");

const db = require("../models");
const listController = require("../controllers/list.controller");

const { mongoose } = db;
let mongod;

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

// Réponse Express minimale pour appeler un contrôleur
const fakeRes = () => {
  const res = { statusCode: 200, body: undefined };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.send = (body) => {
    res.body = body;
    return res;
  };
  res.json = res.send;
  return res;
};

test("User : le mot de passe est haché à la création et pas re-haché ensuite", async () => {
  const user = await db.users.create({
    username: "alice",
    email: "alice@exemple.fr",
    password: "motdepasse1",
  });
  assert.match(user.password, /^\$2b\$10\$/);
  const hash = user.password;

  const logged = await db.users.login("alice@exemple.fr", "motdepasse1");
  assert.equal(String(logged._id), String(user._id));
  await assert.rejects(db.users.login("alice@exemple.fr", "mauvais"), /Incorrect password/);

  user.username = "alice2";
  await user.save();
  assert.equal(user.password, hash);

  user.password = "nouveau-mdp";
  await user.save();
  assert.notEqual(user.password, hash);
  await db.users.login("alice@exemple.fr", "nouveau-mdp");
});

test("List.update : écrit avec la bonne version, refuse une version périmée", async () => {
  const owner = new mongoose.Types.ObjectId();
  const list = await db.lists.create({ title: "Courses", user: owner, hasAisles: false });
  const req = (body) => ({ params: { id: String(list._id) }, userId: String(owner), body });

  const ok = fakeRes();
  await listController.update(
    req({
      expectedVersion: list.__v,
      title: "Courses du samedi",
      customProducts: [{ title: "Lampe", link: "https://exemple.fr/lampe", price: 19.99 }],
    }),
    ok
  );
  assert.equal(ok.statusCode, 200);
  assert.equal(ok.body.title, "Courses du samedi");
  assert.equal(ok.body.__v, list.__v + 1);
  assert.equal(ok.body.customProducts[0].price, 19.99);

  const stale = fakeRes();
  await listController.update(req({ expectedVersion: list.__v, title: "Périmé" }), stale);
  assert.notEqual(stale.statusCode, 200);
  const stored = await db.lists.findById(list._id);
  assert.equal(stored.title, "Courses du samedi");
});

test("findByIdAndUpdate avec returnDocument: after renvoie le document modifié", async () => {
  const rayon = await db.rayons.create({ title: "Fruits", user: new mongoose.Types.ObjectId() });
  const updated = await db.rayons.findByIdAndUpdate(
    rayon._id,
    { title: "Fruits et légumes" },
    { returnDocument: "after" }
  );
  assert.equal(updated.title, "Fruits et légumes");
});
