# Database Integration

Always use **parameterized queries** (`cursor.execute('SELECT * FROM items WHERE id = ?', (item_id,))`) — never interpolate user input into SQL strings.