const express = require('express');
const app = express();
const PORT = 5000;
const cors = require('cors');
app.use(cors());
const { Pool } = require('pg');

// Middleware to parse JSON body
app.use(express.json());

const pool = new Pool({
    database: 'postgres',
    user: 'postgres',
    host: 'localhost',
    password: 'password',
    port: 5432,
});

// GET all employees
app.get('/employees', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM employee');
        res.json(result.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: err.message });
    }
});

// POST /login route
app.post('/login', (req, res) => {
    console.log('req.body', req.body);

    const { username, password } = req.body;

    // Mock validation
    if (username === 'hari' && password === '1234') {
        return res.status(200).json({
            success: true,
            message: 'Login successful'
        });
    }

    res.status(401).json({
        success: false,
        message: 'Invalid credentials'
    });
});

app.put('/employees/:id', async (req, res) => {
    const { id } = req.params;          // employee id from URL
    const { name, dept, join_year } = req.body; // updated values from request body
    const errors = validateEmployee(req.body);
    try {


        // ✅ If any validation errors exist, return them
        if (Object.keys(errors).length > 0) {
            return res.status(400).json({ errors });
        }

        const result = await pool.query(`UPDATE employee SET name = $1, dept = $2, join_year = $3 WHERE id = $4 RETURNING *`, [name, dept, join_year, id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Employee not found' });
        }

        res.json({ message: 'Employee updated successfully', data: result.rows[0] });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: err.message });
    }
});

app.delete('/employees/:id', async (req, res) => {
    try {
        const { id } = req.params;

        // Validate ID (should be an integer)
        if (!/^\d+$/.test(id)) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }

        const { rows } = await pool.query(
            'DELETE FROM employee WHERE id = $1 RETURNING *',
            [id]
        );

        // Handle case where no employee exists
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Employee not found' });
        }

        res.status(200).json({
            message: 'Employee deleted successfully',
            deleted: rows[0]
        });
    } catch (error) {
        console.error('❌ Delete error:', error); // Log full error in backend
        res.status(500).json({
            error: 'An unexpected error occurred while deleting employee'
        });
    }
});


//    let errors ={
//       name: "Name must be at least 3 characters",
//       join_year: "Join year must be 4 digits"
//     }


app.post('/employees', async (req, res) => {
    const { name, dept, join_year } = req.body;
    const errors = validateEmployee(req.body);

    try {

        // ✅ If any validation errors exist, return them
        if (Object.keys(errors).length > 0) {
            return res.status(400).json({ errors });
        }

        const { rows } = await pool.query(
            `INSERT INTO employee (name, dept, join_year)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [name, dept, join_year]
        );

        res.status(201).json({ message: 'Created', data: rows[0] });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

function validateEmployee({ name, join_year }) {
    // create empty object for errors
    let errors = {};

    // ✅ Validate name
    if (!name || name.trim().length <= 2) {
        errors.name = 'Name must be at least 3 characters';
    }

    // ✅ Validate join_year
    if (!join_year || join_year.toString().length <= 3) {
        errors.join_year = 'Please enter a proper join year (e.g., 2022)';
    }
    return errors;
}

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});