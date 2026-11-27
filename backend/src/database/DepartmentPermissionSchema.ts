export const departmentPermissionSchema = `
  CREATE TABLE IF NOT EXISTS department_permissions (
    department_id TEXT NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    page TEXT NOT NULL,
    PRIMARY KEY (department_id, page)
  );
  CREATE INDEX IF NOT EXISTS department_permissions_by_page ON department_permissions(page);

  INSERT OR IGNORE INTO department_permissions (department_id, page)
  SELECT e.department_id, p.page
  FROM permissions p
  JOIN employees e ON e.id = p.employee_id;
`
