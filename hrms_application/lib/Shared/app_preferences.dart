import 'package:material_ui/material_ui.dart';

class AppPreferences extends ChangeNotifier {
  AppPreferences._();

  static final AppPreferences instance = AppPreferences._();

  String _language = 'English';
  String _appearance = 'Light';

  String get language => _language;
  String get appearance => _appearance;
  bool get isMalay => _language == 'Bahasa Melayu';

  ThemeMode get themeMode => switch (_appearance) {
    'Light' => ThemeMode.light,
    'Dark' => ThemeMode.dark,
    _ => ThemeMode.system,
  };

  void setLanguage(String value) {
    if (_language == value) return;
    _language = value;
    notifyListeners();
  }

  void setAppearance(String value) {
    if (_appearance == value) return;
    _appearance = value;
    notifyListeners();
  }

  String text(String english) {
    if (!isMalay) return english;
    return _malayText[english] ?? english;
  }
}

const Map<String, String> _malayText = {
  'Settings': 'Tetapan',
  'Personalize your app': 'Peribadikan aplikasi anda',
  'APP': 'APLIKASI',
  'Language': 'Bahasa',
  'Appearance': 'Paparan',
  'System default': 'Ikut sistem',
  'Light': 'Cerah',
  'Dark': 'Gelap',
  'Device Information': 'Maklumat Peranti',
  'DEVICE': 'PERANTI',
  'APPLICATION': 'APLIKASI',
  'Device name': 'Nama peranti',
  'Operating system': 'Sistem operasi',
  'Battery status': 'Status bateri',
  'Version': 'Versi',
  'Build': 'Binaan',
  'Device data is read directly from this device.':
      'Maklumat peranti dibaca terus daripada peranti ini.',
  'Reading device information...': 'Sedang membaca maklumat peranti...',
  'Reading battery status...': 'Sedang membaca status bateri...',
  'Device information is unavailable right now.':
      'Maklumat peranti tidak tersedia buat masa ini.',
  'Charging': 'Sedang dicas',
  'Connected, not charging': 'Disambungkan, tidak dicas',
  'Discharging': 'Sedang digunakan',
  'Fully charged': 'Dicas penuh',
  'Unknown': 'Tidak diketahui',
  'Unavailable': 'Tidak tersedia',
  'Choose an option': 'Pilih pilihan',
  'English': 'English',
  'Bahasa Melayu': 'Bahasa Melayu',
  'Close': 'Tutup',
  'Back to dashboard': 'Kembali ke papan pemuka',
  'Welcome, ': 'Selamat datang, ',
  'CLOCK IN': 'MASUK',
  'CLOCK OUT': 'KELUAR',
  'Attendance': 'Kehadiran',
  'Leave': 'Cuti',
  'Claims': 'Tuntutan',
  'Payslip': 'Slip Gaji',
  'Home': 'Utama',
  'Website': 'Laman web',
  'Profile': 'Profil',
  'Notifications': 'Notifikasi',
  'Search': 'Cari',
  'All': 'Semua',
  'Unread': 'Belum dibaca',
  'Mark all as read': 'Tandakan semua dibaca',
  'Yesterday': 'Semalam',
  'Monday, December 21, 2026': 'Isnin, 21 Disember 2026',
  "Looks like there's nothing here": 'Nampaknya tiada apa-apa di sini',
  'Attendance reminder': 'Peringatan kehadiran',
  'Your workday is scheduled to start at 9:00 AM.':
      'Hari kerja anda dijadualkan bermula pada 9:00 pagi.',
  'Leave request update': 'Kemaskini permohonan cuti',
  'Your leave request has a new update.':
      'Permohonan cuti anda mempunyai kemaskini baharu.',
  'Team meeting reminder': 'Peringatan mesyuarat pasukan',
  'The weekly team meeting starts at 10:30 AM.':
      'Mesyuarat mingguan pasukan bermula pada 10:30 pagi.',
  'Clock-in recorded': 'Rekod masuk disimpan',
  'Your attendance was recorded at 9:02 AM.':
      'Kehadiran anda direkodkan pada 9:02 pagi.',
  'Payslip is ready': 'Slip gaji tersedia',
  'Your December payslip is available to view.':
      'Slip gaji Disember anda sedia untuk dilihat.',
  'Leave request approved': 'Permohonan cuti diluluskan',
  'Your leave request for next week was approved.':
      'Permohonan cuti anda untuk minggu hadapan telah diluluskan.',
  'Company announcement': 'Pengumuman syarikat',
  'There is a new update from your HR team.':
      'Terdapat kemaskini baharu daripada pasukan HR anda.',
  'Profile information updated': 'Maklumat profil dikemaskini',
  'Your profile details were updated successfully.':
      'Butiran profil anda berjaya dikemaskini.',
  'Benefits guide updated': 'Panduan manfaat dikemaskini',
  'The employee benefits guide is now available.':
      'Panduan manfaat pekerja kini tersedia.',
  'Monday': 'Isnin',
  'Tuesday': 'Selasa',
  'Wednesday': 'Rabu',
  'Thursday': 'Khamis',
  'Friday': 'Jumaat',
  'Saturday': 'Sabtu',
  'Sunday': 'Ahad',
  'Mon': 'Isn',
  'Tue': 'Sel',
  'Wed': 'Rab',
  'Thu': 'Kha',
  'Fri': 'Jum',
  'Sat': 'Sab',
  'Sun': 'Aha',
  'January': 'Januari',
  'February': 'Februari',
  'March': 'Mac',
  'April': 'April',
  'May': 'Mei',
  'June': 'Jun',
  'July': 'Julai',
  'August': 'Ogos',
  'September': 'September',
  'October': 'Oktober',
  'November': 'November',
  'December': 'Disember',
  'Back': 'Kembali',
  'Your attendance record': 'Rekod kehadiran anda',
  'Present': 'Hadir',
  'Completed': 'Selesai',
  'Personal information': 'Maklumat peribadi',
  'Full name': 'Nama penuh',
  'Your account and employment details': 'Maklumat akaun dan pekerjaan anda',
  'Log out': 'Log keluar',
  'Employee ID': 'ID pekerja',
  'Email': 'E-mel',
  'Phone': 'Telefon',
  'Nationality': 'Warganegara',
  'Department': 'Jabatan',
  'Position': 'Jawatan',
  'Employment type': 'Jenis pekerjaan',
  'Access status': 'Status akses',
  'Start date': 'Tarikh mula',
  'Saved records': 'Rekod disimpan',
  'No records yet': 'Belum ada rekod',
  'Preview records are kept only while the app is open.':
      'Rekod pratonton disimpan selagi aplikasi dibuka.',
  'Today': 'Hari ini',
  'Preview': 'Pratonton',
  'DAY': 'HARI',
  'DATE': 'TARIKH',
  'TIME': 'MASA',
  'STATUS': 'STATUS',
  'EVENT': 'PERISTIWA',
  'Are you sure you want to log out of your account?':
      'Anda pasti mahu log keluar daripada akaun ini?',
  'Cancel': 'Batal',
  'Log out?': 'Log keluar?',
};
