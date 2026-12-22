import 'package:flutter/material.dart';
import 'hrflow_api.dart';

const blue = Color(0xFF0962D8);
const ink = Color(0xFF182940);
const mint = Color(0xFF00CFA5);

void main() => runApp(const HrFlowApp());

class HrFlowApp extends StatelessWidget {
  const HrFlowApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(debugShowCheckedModeBanner: false, title: 'HRFlow',
    theme: ThemeData(colorScheme: ColorScheme.fromSeed(seedColor: blue), scaffoldBackgroundColor: const Color(0xFFF4F6F9), useMaterial3: true),
    home: const HomePage());
}

class HomePage extends StatefulWidget { const HomePage({super.key}); @override State<HomePage> createState() => _HomePageState(); }
class _HomePageState extends State<HomePage> {
  final api = HrflowApi(); final id = TextEditingController(); final password = TextEditingController();
  Map<String,dynamic>? employee, attendance; bool loading = true, busy = false; String? error; int tab = 0;
  @override void initState() { super.initState(); _start(); }
  Future<void> _start() async { try { final user = await api.session(); if (user != null) { employee = user; attendance = await api.attendance(); } } catch (_) {} if (mounted) setState(() => loading = false); }
  Future<void> _login() async { setState(() {busy=true;error=null;}); try { employee=await api.login(id.text.trim(),password.text); attendance=await api.attendance(); } catch(e) {error=e.toString().replaceFirst('Exception: ','');} if(mounted)setState(()=>busy=false); }
  Future<void> _clock() async { if (attendance==null || busy) return; final eventType=attendance!['clockedIn']==true?'out':'in'; setState(()=>busy=true); try { await api.clock(eventType); attendance=await api.attendance(); error=null; } catch(e){error=e.toString().replaceFirst('Exception: ','');} if(mounted)setState(()=>busy=false); }
  @override Widget build(BuildContext context) {
    if (loading) return const Scaffold(body: Center(child:CircularProgressIndicator()));
    if(employee==null) return _loginPage();
    final name=(employee!['name']??'there').toString().split(' ').first;
    return Scaffold(body: SafeArea(child: Column(children:[Expanded(child:RefreshIndicator(onRefresh:() async {attendance=await api.attendance();setState((){});},child:ListView(padding:const EdgeInsets.fromLTRB(16,18,16,20),children:[
      Row(children:[Expanded(child:Text('Good morning, 👋\n$name.',style:const TextStyle(fontSize:23,fontWeight:FontWeight.w800,color:ink,height:1.18))),CircleAvatar(radius:23,backgroundColor:const Color(0xFFDDEBFF),child:Text(name.substring(0,1).toUpperCase(),style:const TextStyle(color:blue,fontWeight:FontWeight.bold)))]),
      const SizedBox(height:4),const Text('Begin another great day by clocking in.',style:TextStyle(color:Color(0xFF64748B),fontSize:13)),const SizedBox(height:18),
      _timeCard(),if(error!=null)...[const SizedBox(height:10),Text(error!,style:const TextStyle(color:Color(0xFFB42318)))],const SizedBox(height:14),
      GridView.count(shrinkWrap:true,physics:const NeverScrollableScrollPhysics(),crossAxisCount:2,mainAxisSpacing:10,crossAxisSpacing:10,childAspectRatio:1.55,children:[_tile(Icons.receipt_long,'Claims',0xFF0962D8),_tile(Icons.event_available,'Leave',0xFF0962D8),_tile(Icons.calendar_month,'Attendance',0xFF0962D8),_tile(Icons.payments_outlined,'Payslip',0xFF0962D8)]),
    ]))),_nav()])));
  }
  Widget _timeCard(){final now=DateTime.now();final clockedIn=attendance?['clockedIn']==true;final time='${now.hour%12==0?12:now.hour%12}:${now.minute.toString().padLeft(2,'0')}';return Container(padding:const EdgeInsets.all(15),decoration:BoxDecoration(color:Colors.white,borderRadius:BorderRadius.circular(16),boxShadow:[BoxShadow(color:ink.withValues(alpha:.06),blurRadius:12,offset:const Offset(0,4))]),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[Text('${['MON','TUE','WED','THU','FRI','SAT','SUN'][now.weekday-1]}, ${now.day} ${['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][now.month-1]}',style:const TextStyle(fontSize:11,fontWeight:FontWeight.w700)),const SizedBox(height:4),Text('$time${now.hour<12?'AM':'PM'}',style:const TextStyle(fontSize:34,fontWeight:FontWeight.w800,color:ink,height:1)),Text(clockedIn?'On time':'Ready to clock in',style:const TextStyle(fontSize:11,color:mint,fontWeight:FontWeight.w600)),const SizedBox(height:15),const Text('WORKING HOURS',style:TextStyle(fontSize:10,fontWeight:FontWeight.w700,color:Color(0xFF64748B))),const Text('Starts 9:00 AM · Ends 6:00 PM · 60 min break',style:TextStyle(fontSize:10,color:Color(0xFF64748B))),const SizedBox(height:12),SizedBox(width:double.infinity,height:42,child:FilledButton(onPressed:busy?null:_clock,style:FilledButton.styleFrom(backgroundColor:clockedIn?const Color(0xFFE52222):mint,foregroundColor:Colors.white,shape:RoundedRectangleBorder(borderRadius:BorderRadius.circular(8))),child:Text(busy?'Please wait…':clockedIn?'Clock out':'Clock in')))]));}
  Widget _tile(IconData icon,String label,int color)=>InkWell(onTap:(){setState(()=>error='$label is available in the HRFlow web workspace.');},borderRadius:BorderRadius.circular(13),child:Container(decoration:BoxDecoration(color:Colors.white,borderRadius:BorderRadius.circular(13)),child:Column(mainAxisAlignment:MainAxisAlignment.center,children:[Icon(icon,color:Color(color),size:26),const SizedBox(height:5),Text(label,style:const TextStyle(color:ink,fontWeight:FontWeight.w600,fontSize:12))])));
  Widget _nav()=>Container(height:58,decoration:const BoxDecoration(color:Colors.white,border:Border(top:BorderSide(color:Color(0xFFE4EAF2)))),child:Row(mainAxisAlignment:MainAxisAlignment.spaceAround,children:[_navItem(Icons.home,'Home',0),_navItem(Icons.person_outline,'My info',1),IconButton.filled(onPressed:()=>setState(()=>error='Choose an action from the dashboard.'),icon:const Icon(Icons.add)),_navItem(Icons.notifications_none,'Inbox',2),_navItem(Icons.grid_view,'More',3)]));
  Widget _navItem(IconData icon,String label,int value)=>InkWell(onTap:()=>setState(()=>tab=value),child:Column(mainAxisAlignment:MainAxisAlignment.center,children:[Icon(icon,color:tab==value?blue:const Color(0xFF8794A8),size:20),Text(label,style:TextStyle(fontSize:9,color:tab==value?blue:const Color(0xFF8794A8)))]));
  Widget _loginPage()=>Scaffold(body:Center(child:SingleChildScrollView(padding:const EdgeInsets.all(24),child:Column(mainAxisSize:MainAxisSize.min,children:[const Icon(Icons.apartment_rounded,color:blue,size:48),const Text('HRFlow',style:TextStyle(fontSize:25,fontWeight:FontWeight.bold,color:ink)),const SizedBox(height:20),TextField(controller:id,decoration:const InputDecoration(labelText:'Employee ID',border:OutlineInputBorder())),const SizedBox(height:12),TextField(controller:password,obscureText:true,onSubmitted:(_)=>_login(),decoration:const InputDecoration(labelText:'Password',border:OutlineInputBorder())),if(error!=null)Padding(padding:const EdgeInsets.all(8),child:Text(error!,style:const TextStyle(color:Colors.red))),const SizedBox(height:16),SizedBox(width:double.infinity,child:FilledButton(onPressed:busy?null:_login,child:Text(busy?'Signing in…':'Log in')))]))));
}
