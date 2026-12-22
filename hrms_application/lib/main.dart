import 'package:flutter/material.dart';

import 'hrflow_api.dart';

const brandBlue = Color(0xFF0962D8);
const brandNavy = Color(0xFF182940);
const brandMint = Color(0xFF00CFA5);

void main() => runApp(const HrmsApp());

class HrmsApp extends StatelessWidget {
  const HrmsApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'HRMS',
    debugShowCheckedModeBanner: false,
    theme: ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(seedColor: brandBlue),
      scaffoldBackgroundColor: Colors.white,
    ),
    home: const HrmsHome(),
  );
}

class HrmsHome extends StatefulWidget {
  const HrmsHome({super.key});
  @override
  State<HrmsHome> createState() => _HrmsHomeState();
}

class _HrmsHomeState extends State<HrmsHome> {
  final api = HrflowApi();
  final employeeId = TextEditingController();
  final password = TextEditingController();
  Map<String, dynamic>? employee;
  Map<String, dynamic>? attendance;
  bool busy = false, rememberMe = true, showPassword = false;
  String? error;

  @override
  void dispose() {
    employeeId.dispose();
    password.dispose();
    super.dispose();
  }

  Future<void> login() async {
    if (busy) return;
    setState(() {
      busy = true;
      error = null;
    });
    try {
      employee = await api.login(
        employeeId.text.trim(),
        password.text,
        remember: rememberMe,
      );
      attendance = await api.attendance();
    } catch (reason) {
      error = reason.toString().replaceFirst('Exception: ', '');
    }
    if (mounted) setState(() => busy = false);
  }

  Future<void> clock() async {
    if (busy || attendance == null) return;
    final event = attendance!['clockedIn'] == true ? 'out' : 'in';
    setState(() {
      busy = true;
      error = null;
    });
    try {
      await api.clock(event);
      attendance = await api.attendance();
    } catch (reason) {
      error = reason.toString().replaceFirst('Exception: ', '');
    }
    if (mounted) setState(() => busy = false);
  }

  @override
  Widget build(BuildContext context) =>
      employee == null ? loginPage() : dashboardPage();

  Widget loginPage() => Scaffold(
    body: LayoutBuilder(
      builder: (context, constraints) => SingleChildScrollView(
        physics: const ClampingScrollPhysics(),
        child: ConstrainedBox(
          constraints: BoxConstraints(minHeight: constraints.maxHeight),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              SizedBox(
                height: 220,
                child: ClipPath(
                  clipper: LoginHeaderClipper(),
                  child: Container(
                    padding: const EdgeInsets.fromLTRB(24, 50, 24, 24),
                    decoration: const BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                        colors: [
                          Color(0xFF4388F3),
                          Color(0xFF0962D8),
                          Color(0xFF1748C8),
                        ],
                      ),
                    ),
                    child: const Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            BrandMark(size: 34),
                            SizedBox(width: 10),
                            Text(
                              'HRMS',
                              style: TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.w700,
                                fontSize: 16,
                                letterSpacing: .5,
                              ),
                            ),
                          ],
                        ),
                        Spacer(),
                        Text(
                          'Welcome back,',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 15,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                        Text(
                          'Log in!',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 36,
                            height: 1.1,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -.6,
                          ),
                        ),
                        SizedBox(height: 22),
                      ],
                    ),
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(22, 34, 22, 28),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text(
                      'Sign in to your workspace',
                      style: TextStyle(color: Color(0xFF64748B), fontSize: 13),
                    ),
                    const SizedBox(height: 24),
                    _field(
                      controller: employeeId,
                      label: 'EMPLOYEE ID',
                      icon: Icons.badge_outlined,
                      textInputAction: TextInputAction.next,
                    ),
                    const SizedBox(height: 17),
                    _field(
                      controller: password,
                      label: 'PASSWORD',
                      icon: Icons.lock_outline_rounded,
                      obscure: !showPassword,
                      textInputAction: TextInputAction.done,
                      onSubmitted: (_) => login(),
                      suffix: IconButton(
                        tooltip: showPassword
                            ? 'Hide password'
                            : 'Show password',
                        onPressed: () =>
                            setState(() => showPassword = !showPassword),
                        icon: Icon(
                          showPassword
                              ? Icons.visibility_off_outlined
                              : Icons.visibility_outlined,
                          size: 19,
                          color: const Color(0xFF66758B),
                        ),
                      ),
                    ),
                    const SizedBox(height: 9),
                    Row(
                      children: [
                        Checkbox(
                          value: rememberMe,
                          activeColor: brandBlue,
                          onChanged: (value) =>
                              setState(() => rememberMe = value ?? false),
                          visualDensity: VisualDensity.compact,
                        ),
                        const Text(
                          'Remember me',
                          style: TextStyle(
                            fontSize: 12,
                            color: Color(0xFF475569),
                          ),
                        ),
                        const Spacer(),
                        TextButton(
                          onPressed: () => showDialog<void>(
                            context: context,
                            builder: (context) => AlertDialog(
                              title: const Text('Forgot password?'),
                              content: const Text(
                                'Contact your HRFlow administrator to reset your password.',
                              ),
                              actions: [
                                TextButton(
                                  onPressed: () => Navigator.pop(context),
                                  child: const Text('Close'),
                                ),
                              ],
                            ),
                          ),
                          child: const Text(
                            'Forgot password?',
                            style: TextStyle(fontSize: 12, color: brandNavy),
                          ),
                        ),
                      ],
                    ),
                    if (error != null)
                      Padding(
                        padding: const EdgeInsets.only(top: 8),
                        child: Text(
                          error!,
                          style: const TextStyle(
                            color: Color(0xFFB42318),
                            fontSize: 13,
                          ),
                        ),
                      ),
                    const SizedBox(height: 24),
                    SizedBox(
                      height: 48,
                      child: FilledButton(
                        onPressed: busy ? null : login,
                        style: FilledButton.styleFrom(
                          backgroundColor: brandBlue,
                          foregroundColor: Colors.white,
                          elevation: 0,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(13),
                          ),
                        ),
                        child: busy
                            ? const SizedBox(
                                width: 20,
                                height: 20,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  color: Colors.white,
                                ),
                              )
                            : const Text(
                                'Log in',
                                style: TextStyle(
                                  fontSize: 15,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    ),
  );

  Widget _field({
    required TextEditingController controller,
    required String label,
    required IconData icon,
    bool obscure = false,
    TextInputAction? textInputAction,
    ValueChanged<String>? onSubmitted,
    Widget? suffix,
  }) => TextField(
    controller: controller,
    obscureText: obscure,
    textInputAction: textInputAction,
    onSubmitted: onSubmitted,
    decoration: InputDecoration(
      labelText: label,
      labelStyle: const TextStyle(
        fontSize: 11,
        color: Color(0xFF46566D),
        fontWeight: FontWeight.w600,
      ),
      prefixIcon: Icon(icon, size: 19, color: brandBlue),
      suffixIcon: suffix,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 15),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: Color(0xFFCED8E6)),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: brandBlue, width: 1.5),
      ),
    ),
  );

  Widget dashboardPage() {
    final name = (employee?['name'] ?? 'there').toString().split(' ').first;
    final clockedIn = attendance?['clockedIn'] == true;
    final now = DateTime.now();
    final time =
        '${now.hour % 12 == 0 ? 12 : now.hour % 12}:${now.minute.toString().padLeft(2, '0')}';
    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            Expanded(
              child: RefreshIndicator(
                onRefresh: () async {
                  attendance = await api.attendance();
                  setState(() {});
                },
                child: ListView(
                  padding: const EdgeInsets.fromLTRB(16, 20, 16, 20),
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            'Good morning, 👋\n$name.',
                            style: const TextStyle(
                              fontSize: 23,
                              fontWeight: FontWeight.w800,
                              color: brandNavy,
                              height: 1.18,
                            ),
                          ),
                        ),
                        CircleAvatar(
                          radius: 23,
                          backgroundColor: const Color(0xFFEAF3FF),
                          child: Text(
                            name.substring(0, 1).toUpperCase(),
                            style: const TextStyle(
                              color: brandBlue,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 5),
                    const Text(
                      'Begin another great day by clocking in.',
                      style: TextStyle(color: Color(0xFF64748B), fontSize: 13),
                    ),
                    const SizedBox(height: 18),
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(16),
                        boxShadow: [
                          BoxShadow(
                            color: brandNavy.withValues(alpha: .06),
                            blurRadius: 12,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '${['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'][now.weekday - 1]}, ${now.day} ${['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][now.month - 1]}',
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            '$time${now.hour < 12 ? 'AM' : 'PM'}',
                            style: const TextStyle(
                              fontSize: 35,
                              fontWeight: FontWeight.w800,
                              color: brandNavy,
                              height: 1,
                            ),
                          ),
                          Text(
                            clockedIn ? 'On time' : 'Ready to clock in',
                            style: const TextStyle(
                              fontSize: 11,
                              color: brandMint,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          const SizedBox(height: 15),
                          const Text(
                            'WORKING HOURS',
                            style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w700,
                              color: Color(0xFF64748B),
                            ),
                          ),
                          const Text(
                            'Starts 9:00 AM · Ends 6:00 PM · 60 min break',
                            style: TextStyle(
                              fontSize: 10,
                              color: Color(0xFF64748B),
                            ),
                          ),
                          const SizedBox(height: 12),
                          SizedBox(
                            width: double.infinity,
                            height: 44,
                            child: FilledButton(
                              onPressed: busy ? null : clock,
                              style: FilledButton.styleFrom(
                                backgroundColor: clockedIn
                                    ? const Color(0xFFE52222)
                                    : brandMint,
                                foregroundColor: Colors.white,
                                elevation: 0,
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(9),
                                ),
                              ),
                              child: Text(
                                busy
                                    ? 'Please wait…'
                                    : clockedIn
                                    ? 'Clock out'
                                    : 'Clock in',
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    if (error != null)
                      Padding(
                        padding: const EdgeInsets.only(top: 12),
                        child: Text(
                          error!,
                          style: const TextStyle(color: Color(0xFFB42318)),
                        ),
                      ),
                    const SizedBox(height: 14),
                    GridView.count(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      crossAxisCount: 2,
                      mainAxisSpacing: 10,
                      crossAxisSpacing: 10,
                      childAspectRatio: 1.55,
                      children: [
                        _tile(Icons.receipt_long, 'Claims'),
                        _tile(Icons.event_available, 'Leave'),
                        _tile(Icons.calendar_month, 'Attendance'),
                        _tile(Icons.payments_outlined, 'Payslip'),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            _nav(),
          ],
        ),
      ),
    );
  }

  Widget _tile(IconData icon, String label) => InkWell(
    onTap: () => setState(
      () => error = '$label is available in the HRFlow web workspace.',
    ),
    borderRadius: BorderRadius.circular(13),
    child: Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(13),
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(icon, color: brandBlue, size: 26),
          const SizedBox(height: 5),
          Text(
            label,
            style: const TextStyle(
              color: brandNavy,
              fontWeight: FontWeight.w600,
              fontSize: 12,
            ),
          ),
        ],
      ),
    ),
  );

  Widget _nav() => Container(
    height: 58,
    decoration: const BoxDecoration(
      color: Colors.white,
      border: Border(top: BorderSide(color: Color(0xFFE4EAF2))),
    ),
    child: Row(
      mainAxisAlignment: MainAxisAlignment.spaceAround,
      children: [
        _navItem(Icons.home, 'Home', 0),
        _navItem(Icons.person_outline, 'My info', 1),
        IconButton.filled(
          onPressed: () =>
              setState(() => error = 'Choose an action from the dashboard.'),
          icon: const Icon(Icons.add),
        ),
        _navItem(Icons.notifications_none, 'Inbox', 2),
        _navItem(Icons.grid_view, 'More', 3),
      ],
    ),
  );
  Widget _navItem(IconData icon, String label, int value) => InkWell(
    onTap: () => setState(() {}),
    child: Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Icon(
          icon,
          color: value == 0 ? brandBlue : const Color(0xFF8794A8),
          size: 20,
        ),
        Text(
          label,
          style: TextStyle(
            fontSize: 9,
            color: value == 0 ? brandBlue : const Color(0xFF8794A8),
          ),
        ),
      ],
    ),
  );
}

class BrandMark extends StatelessWidget {
  const BrandMark({super.key, this.size = 34});
  final double size;
  @override
  Widget build(BuildContext context) => Container(
    width: size,
    height: size,
    padding: EdgeInsets.all(size * .15),
    decoration: BoxDecoration(
      color: brandBlue,
      borderRadius: BorderRadius.circular(size * .23),
    ),
    child: Row(
      children: [
        Expanded(
          child: Container(
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(size * .2),
            ),
          ),
        ),
        SizedBox(width: size * .08),
        Expanded(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Container(
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(size * .16),
                  ),
                ),
              ),
              SizedBox(height: size * .08),
              Expanded(
                child: Container(
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(size * .16),
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    ),
  );
}

class LoginHeaderClipper extends CustomClipper<Path> {
  @override
  Path getClip(Size size) => Path()
    ..lineTo(0, size.height * .72)
    ..cubicTo(
      size.width * .16,
      size.height * .88,
      size.width * .42,
      size.height * .76,
      size.width * .62,
      size.height * .43,
    )
    ..cubicTo(
      size.width * .77,
      size.height * .18,
      size.width * .91,
      size.height * .33,
      size.width,
      size.height * .15,
    )
    ..lineTo(size.width, 0)
    ..close();
  @override
  bool shouldReclip(covariant CustomClipper<Path> oldClipper) => false;
}
