import {serve} from "bun";
import index from "./index.html";
import {Database} from "bun:sqlite";

const db = new Database("data.db");

const getByIdQuery = (id: number) => `SELECT *
                                      FROM board
                                      WHERE id = ${id}`;

const setByIdQuery = (id: number, text: string) => {

  using query = db.query(getByIdQuery(id));
  const data = query.get() as board;

  const fullHistory: string[] = JSON.parse(data.fullHistory);
  fullHistory.push(data.text);
  return `UPDATE board
          SET text        = '${text}',
              fullHistory = '${JSON.stringify(fullHistory)}'
          WHERE id = ${id}`;
};

const server = serve({
  routes: {
    // Serve index.html for all unmatched routes.
    "/*": index,

    "/api/get/:id": (req, res) => {
      const id = parseInt(req.params.id);
      if (id > 9 || id < 1) {
        return Response.error();
      }

      using query = db.query(getByIdQuery(id));
      const data = query.get() as board;
      if (data == null) {
        return Response.error();
      }

      return Response.json(data);
    },

    "/api/set/:id/:text": (req, res) => {
      const id = parseInt(req.params.id);
      const text = req.params.text;
      if (id > 9 || id < 1) {
        return Response.error();
      }

      using existsQuery = db.query(getByIdQuery(id));
      const data = existsQuery.get() as board;
      if (data == null) {
        return Response.error();
      }

      using query = db.query(setByIdQuery(id, text));
      query.run();

      return Response.json({success: true});
    },
  },

  development: process.env.NODE_ENV !== "production" && {
    // Enable browser hot reloading in development
    hmr: true,

    // Echo console logs from the browser to the server
    console: true,
  },
});

process.on("SIGINT", () => {
  db.close();
  process.exit(0);
});

interface board {
  id: number;
  text: string;
  editCount: number;
  fullHistory: string;
}

console.log(`🚀 Server running at ${server.url}`);
