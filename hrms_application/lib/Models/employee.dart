class Employee {
  const Employee({required this.employeeId, required this.name});

  final String employeeId;
  final String name;

  String get firstName {
    final nameParts = name.trim().split(RegExp(r'\s+'));
    return nameParts.isEmpty || nameParts.first.isEmpty
        ? 'there'
        : nameParts.first;
  }

  factory Employee.fromJson(Map<String, dynamic> employeeJson) => Employee(
    employeeId: employeeJson['employeeId']?.toString() ?? '',
    name: employeeJson['name']?.toString() ?? 'there',
  );
}
