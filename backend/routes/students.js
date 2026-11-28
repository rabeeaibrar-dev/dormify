const express = require("express");
const router = express.Router();

const db = require("../config/db");


// GET ALL STUDENTS

router.get("/", (req, res) => {

  const sql = "SELECT * FROM students ORDER BY id DESC";

  db.query(sql, (err, result) => {

    if (err) {
      console.log(err);
      return;
    }

    res.json(result);

  });

});


// ADD STUDENT

router.post("/add", (req, res) => {

  const { name, roll_no, phone, email } = req.body;

  const sql =
    "INSERT INTO students (name, roll_no, phone, email) VALUES (?, ?, ?, ?)";

  db.query(
    sql,
    [name, roll_no, phone, email],

    (err, result) => {

      if (err) {
        console.log(err);
        return;
      }

      res.json({
        message: "Student Added"
      });

    }
  );

});


// DELETE STUDENT

router.delete("/:id", (req, res) => {

  const sql = "DELETE FROM students WHERE id = ?";

  db.query(
    sql,
    [req.params.id],

    (err, result) => {

      if (err) {
        console.log(err);
        return;
      }

      res.json({
        message: "Student Deleted"
      });

    }
  );

});


module.exports = router;