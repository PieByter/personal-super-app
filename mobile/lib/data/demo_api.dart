import 'dart:convert';
import '../core/constants.dart';

/// In-memory backend for Demo Mode.
///
/// Serves realistic sample data for every module so the prototype can be
/// explored without a server, database or login. Changes made in the UI
/// (create / update / delete) are kept in memory until the app is closed.
class DemoApi {
  DemoApi._() {
    _seed();
  }

  static final DemoApi instance = DemoApi._();

  static const _latency = Duration(milliseconds: 150);

  int _generatedId = 0;

  final Map<String, dynamic> _profile = {};
  final List<Map<String, dynamic>> _journal = [];
  final List<Map<String, dynamic>> _journalTags = [];
  final List<Map<String, dynamic>> _bugs = [];
  final List<Map<String, dynamic>> _jobs = [];
  final List<Map<String, dynamic>> _jobWebsites = [];
  final List<Map<String, dynamic>> _jobInterviews = [];
  final List<Map<String, dynamic>> _jobContacts = [];
  final List<Map<String, dynamic>> _projects = [];
  final List<Map<String, dynamic>> _projectTasks = [];
  final List<Map<String, dynamic>> _projectMilestones = [];
  final List<Map<String, dynamic>> _habits = [];
  final List<Map<String, dynamic>> _habitLogs = [];
  final List<Map<String, dynamic>> _dailyMetrics = [];
  final List<Map<String, dynamic>> _subscriptions = [];
  final List<Map<String, dynamic>> _subscriptionPayments = [];
  final List<Map<String, dynamic>> _inventory = [];
  final List<Map<String, dynamic>> _inventoryCategories = [];
  final List<Map<String, dynamic>> _bookmarks = [];
  final List<Map<String, dynamic>> _bookmarkCollections = [];

  // ---------------------------------------------------------------------------
  // Public entry point
  // ---------------------------------------------------------------------------

  Future<dynamic> request(
    String method,
    String url, {
    Map<String, dynamic>? body,
  }) async {
    await Future<void>.delayed(_latency);

    final uri = Uri.parse(url);
    final basePath = Uri.parse(ApiConstants.baseUrl).path;
    var path = uri.path;
    if (basePath.isNotEmpty && path.startsWith(basePath)) {
      path = path.substring(basePath.length);
    }
    if (path.isEmpty) path = '/';

    return _copy(
        _dispatch(method.toUpperCase(), path, uri.queryParameters, body));
  }

  // ---------------------------------------------------------------------------
  // Routing
  // ---------------------------------------------------------------------------

  dynamic _dispatch(
    String method,
    String path,
    Map<String, String> q,
    Map<String, dynamic>? body,
  ) {
    switch (path) {
      case '/auth':
        return _auth(body);
      case '/auth/logout':
      case '/auth/refresh':
        return {'message': 'ok'};
      case '/auth/forgot-password':
        return {
          'message':
              'Mode demo aktif — gunakan tombol "Coba Demo" di halaman login.',
        };
      case '/auth/reset-password':
        return {'message': 'Password berhasil direset (demo).'};

      case '/dashboard':
        return _dashboard();

      case '/profile':
        if (method == 'PUT') {
          _profile.addAll({...?body, 'updatedAt': _ts(0)});
        }
        return _profile;
      case '/profile/password':
        return {'message': 'Password berhasil diubah (demo).'};
      case '/export':
        return q['format'] == 'csv' ? _exportCsv() : _exportJson();

      case '/journal':
        return _crud(
          method,
          _journal,
          q,
          body,
          defaults: (_) => {'isFavorite': false},
        );
      case '/journal/tags':
        return _crud(
          method,
          _journalTags,
          q,
          body,
          defaults: (_) => {'color': '#6366F1'},
        );

      case '/bugs':
        return _crud(
          method,
          _bugs,
          q,
          body,
          defaults: (data) => {
            'status': 'open',
            'severity': 'medium',
            'tags': null,
            'bugCode':
                'BUG-${(100 + _bugs.length + 1).toString().padLeft(3, '0')}',
            'solvedAt': null,
          },
          onUpdate: (data) {
            final status = data['status'];
            if (status == null) return null;
            return {'solvedAt': status == 'solved' ? _ts(0) : null};
          },
        );

      case '/jobs':
        return _crud(
          method,
          _jobs,
          q,
          body,
          defaults: (_) => {'isFavorite': false},
        );
      case '/jobs/websites':
        return _jobWebsitesRequest(method, q, body);
      case '/jobs/stats':
        return _jobStats();
      case '/jobs/interviews':
        return _crud(
          method,
          _jobInterviews,
          q,
          body,
          filter: _byParam('jobId', q),
          defaults: (_) => {'round': 1, 'status': 'scheduled'},
        );
      case '/jobs/contacts':
        return _crud(
          method,
          _jobContacts,
          q,
          body,
          filter: _byParam('jobId', q),
        );

      case '/projects':
        return _crud(
          method,
          _projects,
          q,
          body,
          defaults: (_) => {
            'status': 'active',
            'priority': 'medium',
            'progress': '0',
            'color': '#8B5CF6',
          },
        );
      case '/projects/tasks':
        return _crud(
          method,
          _projectTasks,
          q,
          body,
          filter: _byParam('projectId', q),
          defaults: (_) => {
            'status': 'todo',
            'priority': 'medium',
            'completedAt': null,
          },
          onUpdate: (data) {
            final status = data['status'];
            if (status == null) return null;
            return {'completedAt': status == 'done' ? _ts(0) : null};
          },
        );
      case '/projects/milestones':
        return _crud(
          method,
          _projectMilestones,
          q,
          body,
          filter: _byParam('projectId', q),
          defaults: (_) => {'isCompleted': false, 'completedAt': null},
          onUpdate: (data) {
            final done = data['isCompleted'];
            if (done == null) return null;
            return {'completedAt': done == true ? _ts(0) : null};
          },
        );

      case '/habits':
        return _crud(
          method,
          _habits,
          q,
          body,
          defaults: (_) => {
            'frequency': 'daily',
            'color': '#F59E0B',
            'isActive': true,
          },
        );
      case '/habits/logs':
        return _habitLogsRequest(method, q, body);
      case '/habits/metrics':
        return _dailyMetricsRequest(method, q, body);
      case '/habits/stats':
        return _habitStats();

      case '/subscriptions':
        return _crud(
          method,
          _subscriptions,
          q,
          body,
          defaults: (_) => {
            'currency': 'IDR',
            'isActive': true,
            'reminderDays': 3,
          },
        );
      case '/subscriptions/payments':
        if (method == 'GET') {
          final rows = _subscriptionPayments
              .where(_byParam('subscriptionId', q) ?? (_) => true)
              .toList()
            ..sort(
              (a, b) => (b['paymentDate'] as String)
                  .compareTo(a['paymentDate'] as String),
            );
          return rows;
        }
        return _crud(method, _subscriptionPayments, q, body);

      case '/inventory':
        return _crud(
          method,
          _inventory,
          q,
          body,
          defaults: (_) => {
            'condition': 'good',
            'isActive': true,
            'photoUrls': null,
          },
        );
      case '/inventory/categories':
        return _crud(method, _inventoryCategories, q, body);

      case '/bookmarks':
        return _crud(
          method,
          _bookmarks,
          q,
          body,
          defaults: (_) => {
            'status': 'unread',
            'isFavorite': false,
          },
        );
      case '/bookmarks/collections':
        return _crud(
          method,
          _bookmarkCollections,
          q,
          body,
          defaults: (_) => {'color': '#EC4899'},
        );

      default:
        throw Exception('Demo Mode belum mendukung endpoint: $method $path');
    }
  }

  // ---------------------------------------------------------------------------
  // Generic CRUD helpers
  // ---------------------------------------------------------------------------

  dynamic _crud(
    String method,
    List<Map<String, dynamic>> rows,
    Map<String, String> q,
    Map<String, dynamic>? body, {
    Map<String, dynamic> Function(Map<String, dynamic> data)? defaults,
    Map<String, dynamic>? Function(Map<String, dynamic> data)? onUpdate,
    bool Function(Map<String, dynamic> row)? filter,
  }) {
    final data = body ?? const <String, dynamic>{};

    switch (method) {
      case 'GET':
        final result = filter == null ? [...rows] : rows.where(filter).toList();
        return result;

      case 'POST':
        final row = <String, dynamic>{
          ...?defaults?.call(data),
          ...data,
          'id': _newId(),
          'createdAt': _ts(0),
          'updatedAt': _ts(0),
        };
        rows.insert(0, row);
        return row;

      case 'PUT':
        final index = rows.indexWhere((r) => r['id'] == q['id']);
        if (index == -1) throw Exception('Demo: data tidak ditemukan');
        final updated = <String, dynamic>{
          ...rows[index],
          ...data,
          ...?onUpdate?.call(data),
          'updatedAt': _ts(0),
        };
        rows[index] = updated;
        return updated;

      case 'DELETE':
        rows.removeWhere((r) => r['id'] == q['id']);
        return {'success': true};

      default:
        throw Exception('Demo: method $method tidak didukung');
    }
  }

  bool Function(Map<String, dynamic>)? _byParam(
      String key, Map<String, String> q) {
    final value = q[key];
    if (value == null) return null;
    return (row) => row[key] == value;
  }

  // ---------------------------------------------------------------------------
  // Module-specific handlers
  // ---------------------------------------------------------------------------

  Map<String, dynamic> _auth(Map<String, dynamic>? body) {
    return {
      'user': {
        'id': _profile['id'],
        'email': _profile['email'],
        'fullName': _profile['fullName'],
        'role': 'user',
      },
      'accessToken': 'demo-access-token',
      'refreshToken': 'demo-refresh-token',
    };
  }

  Map<String, dynamic> _dashboard() {
    final weekAgo = _date(-7);

    final habitStats = _habits.map((h) {
      final completed = _habitLogs
          .where(
            (l) =>
                l['habitId'] == h['id'] &&
                (l['logDate'] as String).compareTo(weekAgo) >= 0,
          )
          .length;
      return {
        'habitId': h['id'],
        'habitName': h['name'],
        'completedDays': completed,
      };
    }).toList()
      ..sort(
        (a, b) =>
            (b['completedDays'] as int).compareTo(a['completedDays'] as int),
      );

    final monthlyCost = _subscriptions
        .where((s) => s['isActive'] == true && s['billingCycle'] == 'monthly')
        .fold<double>(
            0, (sum, s) => sum + (double.tryParse('${s['amount']}') ?? 0));

    return {
      'isAdmin': false,
      'projects': {
        'total': _projects.length,
        'active': _projects.where((p) => p['status'] == 'active').length,
      },
      'tasks': {
        'total': _projectTasks.length,
        'todo': _projectTasks.where((t) => t['status'] == 'todo').length,
        'inProgress':
            _projectTasks.where((t) => t['status'] == 'in_progress').length,
        'done': _projectTasks.where((t) => t['status'] == 'done').length,
      },
      'habits': habitStats.take(5).toList(),
      'jobs': {
        'total': _jobs.length,
        'interview': _jobs.where((j) => j['status'] == 'interview').length,
        'offer': _jobs.where((j) => j['status'] == 'offer').length,
        'rejected': _jobs.where((j) => j['status'] == 'rejected').length,
      },
      'bugs': {
        'total': _bugs.length,
        'open': _bugs.where((b) => b['status'] == 'open').length,
        'solved': _bugs.where((b) => b['status'] == 'solved').length,
      },
      'subscriptions': {'monthlyCost': monthlyCost.toStringAsFixed(0)},
    };
  }

  dynamic _jobWebsitesRequest(
    String method,
    Map<String, String> q,
    Map<String, dynamic>? body,
  ) {
    if (method == 'GET') {
      return _jobWebsites.map((w) {
        final apps = _jobs.where((j) => j['websiteId'] == w['id']).toList();
        String? lastAppliedAt;
        for (final app in apps) {
          final date = app['applicationDate'] as String?;
          if (date != null &&
              (lastAppliedAt == null || date.compareTo(lastAppliedAt) > 0)) {
            lastAppliedAt = date;
          }
        }
        return {
          ...w,
          'totalApplications': apps.length,
          'lastAppliedAt': lastAppliedAt,
        };
      }).toList();
    }

    final result = _crud(
      method,
      _jobWebsites,
      q,
      body,
      defaults: (_) => {'status': 'active'},
    );

    if (method == 'DELETE') {
      for (final job in _jobs) {
        if (job['websiteId'] == q['id']) job['websiteId'] = null;
      }
    }
    return result;
  }

  Map<String, dynamic> _jobStats() {
    final total = _jobs.length;
    final byStatus = <String, int>{};
    for (final job in _jobs) {
      final status = (job['status'] ?? 'applied') as String;
      byStatus[status] = (byStatus[status] ?? 0) + 1;
    }

    int countWhere(List<String> statuses) =>
        _jobs.where((j) => statuses.contains(j['status'])).length;

    final responded = countWhere(
        ['interview', 'technical_test', 'offer', 'rejected', 'accepted']);
    final interviewed =
        countWhere(['interview', 'technical_test', 'offer', 'accepted']);
    final offered = countWhere(['offer', 'accepted']);
    final thirtyDaysAgo = _date(-30);
    final recent = _jobs
        .where((j) =>
            ((j['applicationDate'] as String?) ?? '')
                .compareTo(thirtyDaysAgo) >=
            0)
        .length;

    int rate(int count) => total > 0 ? (count * 100 / total).round() : 0;

    return {
      'total': total,
      'byStatus': byStatus,
      'responseRate': rate(responded),
      'interviewRate': rate(interviewed),
      'offerRate': rate(offered),
      'recent30Days': recent,
    };
  }

  dynamic _habitLogsRequest(
    String method,
    Map<String, String> q,
    Map<String, dynamic>? body,
  ) {
    if (method == 'GET') {
      final filter = _byParam('habitId', q);
      return (_habitLogs.where(filter ?? (_) => true).toList())
        ..sort(
          (a, b) => (b['logDate'] as String).compareTo(a['logDate'] as String),
        );
    }

    if (method == 'POST') {
      final data = body ?? const <String, dynamic>{};
      final index = _habitLogs.indexWhere(
        (l) =>
            l['habitId'] == data['habitId'] && l['logDate'] == data['logDate'],
      );
      if (index >= 0) {
        _habitLogs[index] = {..._habitLogs[index], ...data};
        return _habitLogs[index];
      }
      final row = <String, dynamic>{
        'value': '1',
        ...data,
        'id': _newId(),
        'createdAt': _ts(0),
      };
      _habitLogs.insert(0, row);
      return row;
    }

    return _crud(method, _habitLogs, q, body);
  }

  dynamic _dailyMetricsRequest(
    String method,
    Map<String, String> q,
    Map<String, dynamic>? body,
  ) {
    if (method == 'GET') {
      final date = q['date'];
      if (date != null) {
        for (final metric in _dailyMetrics) {
          if (metric['metricDate'] == date) return metric;
        }
        return null;
      }
      return [..._dailyMetrics]..sort(
          (a, b) =>
              (b['metricDate'] as String).compareTo(a['metricDate'] as String),
        );
    }

    if (method == 'POST') {
      final data = body ?? const <String, dynamic>{};
      final index = _dailyMetrics.indexWhere(
        (m) => m['metricDate'] == data['metricDate'],
      );
      if (index >= 0) {
        _dailyMetrics[index] = {
          ..._dailyMetrics[index],
          ...data,
          'updatedAt': _ts(0),
        };
        return _dailyMetrics[index];
      }
      final row = <String, dynamic>{
        ...data,
        'id': _newId(),
        'createdAt': _ts(0),
        'updatedAt': _ts(0),
      };
      _dailyMetrics.insert(0, row);
      return row;
    }

    return _crud(method, _dailyMetrics, q, body);
  }

  List<Map<String, dynamic>> _habitStats() {
    final today = _date(0);
    final since = _date(-90);
    final result = <Map<String, dynamic>>[];

    for (final habit in _habits) {
      final dates = _habitLogs
          .where(
            (l) =>
                l['habitId'] == habit['id'] &&
                (l['logDate'] as String).compareTo(since) >= 0,
          )
          .map((l) => l['logDate'] as String)
          .toSet();
      final sorted = dates.toList()..sort();
      result.add({
        'id': habit['id'],
        'name': habit['name'],
        'currentStreak': _streak(dates, today),
        'longestStreak': _longestStreak(sorted),
        'totalLogs': dates.length,
        'last90Days': sorted,
      });
    }

    return result;
  }

  int _streak(Set<String> dates, String today) {
    var streak = 0;
    var day = dates.contains(today) ? today : _addDays(today, -1);
    while (dates.contains(day)) {
      streak++;
      day = _addDays(day, -1);
    }
    return streak;
  }

  int _longestStreak(List<String> sortedDates) {
    var longest = 0;
    var current = 0;
    String? previous;
    for (final day in sortedDates) {
      current =
          (previous != null && _addDays(previous, 1) == day) ? current + 1 : 1;
      if (current > longest) longest = current;
      previous = day;
    }
    return longest;
  }

  Map<String, dynamic> _exportJson() {
    return {
      'exportedAt': _ts(0),
      'profile': _profile,
      'journal': {'entries': _journal, 'tags': _journalTags},
      'bugs': _bugs,
      'jobs': {
        'applications': _jobs,
        'websites': _jobWebsites,
        'interviews': _jobInterviews,
        'contacts': _jobContacts,
      },
      'projects': {
        'projects': _projects,
        'milestones': _projectMilestones,
        'tasks': _projectTasks,
      },
      'habits': {
        'habits': _habits,
        'logs': _habitLogs,
        'dailyMetrics': _dailyMetrics,
      },
      'subscriptions': {
        'subscriptions': _subscriptions,
        'payments': _subscriptionPayments,
      },
      'inventory': {
        'categories': _inventoryCategories,
        'items': _inventory,
      },
      'bookmarks': {
        'collections': _bookmarkCollections,
        'bookmarks': _bookmarks,
      },
    };
  }

  String _exportCsv() {
    final sections = <String, int>{
      'journal': _journal.length,
      'journal_tags': _journalTags.length,
      'bugs': _bugs.length,
      'jobs': _jobs.length,
      'job_websites': _jobWebsites.length,
      'projects': _projects.length,
      'project_tasks': _projectTasks.length,
      'habits': _habits.length,
      'habit_logs': _habitLogs.length,
      'subscriptions': _subscriptions.length,
      'inventory': _inventory.length,
      'bookmarks': _bookmarks.length,
    };
    final buffer = StringBuffer('section,count\n');
    sections.forEach((key, value) => buffer.writeln('$key,$value'));
    return buffer.toString();
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  String _newId() =>
      '20000000-0000-4000-8000-${(++_generatedId).toString().padLeft(12, '0')}';

  String _ts(int offsetDays) =>
      DateTime.now().add(Duration(days: offsetDays)).toIso8601String();

  String _date(int offsetDays) =>
      _day(DateTime.now().add(Duration(days: offsetDays)));

  String _day(DateTime d) =>
      '${d.year.toString().padLeft(4, '0')}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

  String _addDays(String date, int days) {
    final parsed = DateTime.parse('${date}T00:00:00');
    return _day(parsed.add(Duration(days: days)));
  }

  /// Deep-copies JSON-like data so callers cannot mutate the store directly.
  dynamic _copy(dynamic value) {
    if (value == null) return null;
    return jsonDecode(jsonEncode(value));
  }

  // ---------------------------------------------------------------------------
  // Seed data
  // ---------------------------------------------------------------------------

  void _seed() {
    var counter = 0;
    String sid() =>
        '10000000-0000-4000-8000-${(++counter).toString().padLeft(12, '0')}';

    _profile.addAll({
      'id': sid(),
      'email': 'demo@example.com',
      'fullName': 'Demo User',
      'avatarUrl': null,
      'timezone': 'Asia/Jakarta',
      'currency': 'IDR',
      'role': 'user',
      'createdAt': _ts(-30),
      'updatedAt': _ts(0),
    });

    // --- Journal -------------------------------------------------------------
    _journal.addAll([
      {
        'id': sid(),
        'title': 'Fix CORS error di Flutter Web',
        'problem':
            'Request dari Flutter Web ke API lokal selalu diblokir browser dengan error CORS.',
        'rootCause':
            'Server belum mengirim header Access-Control-Allow-Origin untuk preflight OPTIONS.',
        'solution':
            'Tambahkan handler OPTIONS dan header CORS di route API, lalu whitelist origin Flutter Web.',
        'conceptLearned':
            'Browser mengirim preflight request sebelum POST dengan Content-Type application/json.',
        'codeSnippet':
            "const res = new Response(null, { status: 204 });\nres.headers.set('Access-Control-Allow-Origin', '*');",
        'language': 'TypeScript',
        'projectName': 'Personal Super App',
        'isFavorite': true,
        'createdAt': _ts(-1),
        'updatedAt': _ts(-1),
      },
      {
        'id': sid(),
        'title': 'Memahami pola BLoC untuk state management',
        'problem':
            'UI sering rebuild berlebihan dan state sulit dilacak saat memakai setState.',
        'rootCause':
            'State tersebar di banyak widget tanpa satu sumber kebenaran.',
        'solution':
            'Pisahkan event dan state ke BLoC/Cubit sehingga alur data menjadi satu arah.',
        'conceptLearned':
            'Event masuk ke BLoC, diproses, lalu menghasilkan state baru yang didengarkan UI.',
        'codeSnippet': null,
        'language': 'Dart',
        'projectName': 'Personal Super App',
        'isFavorite': false,
        'createdAt': _ts(-4),
        'updatedAt': _ts(-4),
      },
      {
        'id': sid(),
        'title': 'Koneksi Supabase pooler di Vercel',
        'problem':
            'Koneksi database putus-putus saat backend di-deploy ke Vercel (serverless).',
        'rootCause':
            'Parameter khusus Prisma (pgbouncer, connection_limit) ditolak transaction pooler.',
        'solution':
            'Bersihkan parameter tersebut dari DATABASE_URL dan matikan prepared statement (prepare: false).',
        'conceptLearned':
            'Transaction pooler Supabase berjalan di port 6543 dan tidak mendukung prepared statement.',
        'codeSnippet':
            "const client = postgres(connectionString, { prepare: false });",
        'language': 'TypeScript',
        'projectName': 'Personal Super App',
        'isFavorite': true,
        'createdAt': _ts(-9),
        'updatedAt': _ts(-9),
      },
      {
        'id': sid(),
        'title': 'Tips menulis unit test dengan Vitest',
        'problem':
            'Bug kecil sering lolos ke production karena belum ada test otomatis.',
        'rootCause':
            'Belum ada kebiasaan menulis test untuk fungsi murni seperti validasi dan helper.',
        'solution':
            'Mulai dari test untuk fungsi murni, gunakan tabel kasus, dan jalankan di CI.',
        'conceptLearned':
            'Test yang cepat dan terisolasi lebih sering dijalankan daripada test end-to-end.',
        'codeSnippet': null,
        'language': 'TypeScript',
        'projectName': 'Backend API',
        'isFavorite': false,
        'createdAt': _ts(-15),
        'updatedAt': _ts(-15),
      },
    ]);

    _journalTags.addAll([
      {
        'id': sid(),
        'name': 'flutter',
        'color': '#3B82F6',
        'createdAt': _ts(-20)
      },
      {
        'id': sid(),
        'name': 'backend',
        'color': '#8B5CF6',
        'createdAt': _ts(-18)
      },
      {
        'id': sid(),
        'name': 'database',
        'color': '#14B8A6',
        'createdAt': _ts(-12)
      },
      {'id': sid(), 'name': 'tips', 'color': '#F59E0B', 'createdAt': _ts(-8)},
    ]);

    // --- Bugs ----------------------------------------------------------------
    _bugs.addAll([
      {
        'id': sid(),
        'bugCode': 'BUG-001',
        'title': 'Refresh token loop setelah respons 401',
        'projectName': 'Personal Super App',
        'technology': 'Flutter',
        'errorMessage': 'Session expired. Please login again.',
        'errorType': 'AuthError',
        'cause':
            'Request refresh dipanggil berulang saat refresh token juga sudah kedaluwarsa.',
        'solution':
            'Batalkan semua request paralel dan arahkan pengguna ke halaman login sekali saja.',
        'status': 'in_progress',
        'severity': 'high',
        'tags': ['auth', 'mobile'],
        'createdAt': _ts(-2),
        'updatedAt': _ts(-1),
        'solvedAt': null,
      },
      {
        'id': sid(),
        'bugCode': 'BUG-002',
        'title': 'Middleware Edge gagal verifikasi JWT',
        'projectName': 'Personal Super App',
        'technology': 'Next.js',
        'errorMessage': '401 Invalid token di semua endpoint',
        'errorType': 'JsonWebTokenError',
        'cause':
            'Middleware berjalan di Edge runtime sehingga tidak bisa memakai library jsonwebtoken berbasis Node.',
        'solution':
            'Gunakan verifikasi JWT berbasis WebCrypto (jwt-edge) dan pastikan JWT_SECRET ada saat build.',
        'status': 'open',
        'severity': 'critical',
        'tags': ['auth', 'edge'],
        'createdAt': _ts(-1),
        'updatedAt': _ts(-1),
        'solvedAt': null,
      },
      {
        'id': sid(),
        'bugCode': 'BUG-003',
        'title': 'Halaman journal kosong setelah filter tanggal',
        'projectName': 'Personal Super App',
        'technology': 'Flutter',
        'errorMessage': 'No matching entries',
        'errorType': 'StateError',
        'cause':
            'Perbandingan tanggal memakai zona waktu UTC sehingga bergeser satu hari.',
        'solution': 'Samakan format tanggal lokal sebelum membandingkan hari.',
        'status': 'solved',
        'severity': 'medium',
        'tags': ['ui'],
        'createdAt': _ts(-6),
        'updatedAt': _ts(-5),
        'solvedAt': _ts(-5),
      },
      {
        'id': sid(),
        'bugCode': 'BUG-004',
        'title': 'PostgreSQL pooler menolak parameter Prisma',
        'projectName': 'Backend API',
        'technology': 'PostgreSQL',
        'errorMessage': 'unsupported startup parameter: pgbouncer',
        'errorType': 'PostgresError',
        'cause':
            'Parameter koneksi khusus Prisma diteruskan apa adanya ke pooler.',
        'solution':
            'Strip parameter yang tidak dikenal di helper normalizeDatabaseUrl.',
        'status': 'solved',
        'severity': 'high',
        'tags': ['database'],
        'createdAt': _ts(-12),
        'updatedAt': _ts(-11),
        'solvedAt': _ts(-11),
      },
    ]);

    // --- Jobs ----------------------------------------------------------------
    final websiteLinkedIn = sid();
    final websiteJobstreet = sid();
    final websiteGlints = sid();
    final websiteKalibrr = sid();

    _jobWebsites.addAll([
      {
        'id': websiteLinkedIn,
        'name': 'LinkedIn',
        'url': 'https://www.linkedin.com/jobs',
        'status': 'active',
        'notes': 'Pakai email utama. Banyak lowongan remote.',
        'createdAt': _ts(-30),
        'updatedAt': _ts(-30),
      },
      {
        'id': websiteJobstreet,
        'name': 'Jobstreet',
        'url': 'https://www.jobstreet.co.id',
        'status': 'active',
        'notes': 'Update CV tiap bulan.',
        'createdAt': _ts(-28),
        'updatedAt': _ts(-28),
      },
      {
        'id': websiteGlints,
        'name': 'Glints',
        'url': 'https://glints.com/id',
        'status': 'active',
        'notes': 'Bagus untuk startup dan posisi tech.',
        'createdAt': _ts(-25),
        'updatedAt': _ts(-25),
      },
      {
        'id': websiteKalibrr,
        'name': 'Kalibrr',
        'url': 'https://www.kalibrr.com',
        'status': 'inactive',
        'notes': 'Sudah jarang dipakai.',
        'createdAt': _ts(-22),
        'updatedAt': _ts(-10),
      },
    ]);

    final jobTokopedia = sid();
    final jobGojek = sid();
    final jobTraveloka = sid();
    final jobShopee = sid();
    final jobMandiri = sid();
    final jobStartup = sid();

    _jobs.addAll([
      {
        'id': jobTraveloka,
        'companyName': 'Traveloka',
        'position': 'Flutter Developer',
        'salaryRange': 'Rp 14-20 jt',
        'location': 'Jakarta',
        'jobType': 'Full-time',
        'status': 'applied',
        'applicationDate': _date(-1),
        'jobDescription':
            'Mengembangkan aplikasi mobile travel dengan Flutter.',
        'notes': 'Kirim lewat Jobstreet, tunggu balasan recruiter.',
        'url': 'https://www.jobstreet.co.id',
        'isFavorite': false,
        'websiteId': websiteJobstreet,
        'createdAt': _ts(-1),
        'updatedAt': _ts(-1),
      },
      {
        'id': jobStartup,
        'companyName': 'Startup Lokal',
        'position': 'Fullstack Developer',
        'salaryRange': 'Rp 10-15 jt',
        'location': 'Remote',
        'jobType': 'Contract',
        'status': 'screening',
        'applicationDate': _date(-2),
        'jobDescription':
            'Membangun fitur end-to-end dengan Next.js dan PostgreSQL.',
        'notes': 'Sudah dihubungi recruiter via chat.',
        'url': 'https://glints.com/id',
        'isFavorite': false,
        'websiteId': websiteGlints,
        'createdAt': _ts(-2),
        'updatedAt': _ts(-1),
      },
      {
        'id': jobTokopedia,
        'companyName': 'Tokopedia',
        'position': 'Mobile Engineer (Flutter)',
        'salaryRange': 'Rp 15-22 jt',
        'location': 'Jakarta',
        'jobType': 'Full-time',
        'status': 'interview',
        'applicationDate': _date(-3),
        'jobDescription':
            'Mengelola aplikasi mobile skala besar dengan arsitektur modular.',
        'notes': 'Interview HR dijadwalkan minggu ini.',
        'url': 'https://www.linkedin.com/jobs',
        'isFavorite': true,
        'websiteId': websiteLinkedIn,
        'createdAt': _ts(-3),
        'updatedAt': _ts(-1),
      },
      {
        'id': jobGojek,
        'companyName': 'Gojek',
        'position': 'Software Engineer (Backend)',
        'salaryRange': 'Rp 18-25 jt',
        'location': 'Jakarta',
        'jobType': 'Full-time',
        'status': 'technical_test',
        'applicationDate': _date(-5),
        'jobDescription':
            'Mengembangkan layanan backend dengan Go dan PostgreSQL.',
        'notes': 'Technical test dikirim via email, deadline 3 hari.',
        'url': 'https://www.linkedin.com/jobs',
        'isFavorite': false,
        'websiteId': websiteLinkedIn,
        'createdAt': _ts(-5),
        'updatedAt': _ts(-2),
      },
      {
        'id': jobShopee,
        'companyName': 'Shopee',
        'position': 'Mobile Engineer',
        'salaryRange': 'Rp 16-24 jt',
        'location': 'Jakarta',
        'jobType': 'Full-time',
        'status': 'offer',
        'applicationDate': _date(-14),
        'jobDescription': 'Membangun fitur e-commerce di aplikasi mobile.',
        'notes': 'Sudah menerima offering letter, pertimbangkan dulu.',
        'url': 'https://glints.com/id',
        'isFavorite': true,
        'websiteId': websiteGlints,
        'createdAt': _ts(-14),
        'updatedAt': _ts(-4),
      },
      {
        'id': jobMandiri,
        'companyName': 'Bank Mandiri',
        'position': 'Backend Engineer',
        'salaryRange': 'Rp 12-18 jt',
        'location': 'Jakarta',
        'jobType': 'Full-time',
        'status': 'rejected',
        'applicationDate': _date(-20),
        'jobDescription': 'Mengembangkan layanan perbankan digital.',
        'notes': 'Belum cocok dengan kebutuhan pengalaman.',
        'url': 'https://www.jobstreet.co.id',
        'isFavorite': false,
        'websiteId': websiteJobstreet,
        'createdAt': _ts(-20),
        'updatedAt': _ts(-12),
      },
    ]);

    _jobInterviews.addAll([
      {
        'id': sid(),
        'jobId': jobTokopedia,
        'round': 1,
        'interviewType': 'HR Screening',
        'scheduledAt': _ts(2),
        'durationMinutes': 45,
        'location': 'Google Meet',
        'meetingUrl': 'https://meet.google.com/abc-defg-hij',
        'interviewerName': 'Rina Wijaya',
        'interviewerEmail': 'rina.wijaya@example.com',
        'notes': 'Siapkan cerita pengalaman Flutter dan proyek terakhir.',
        'status': 'scheduled',
        'createdAt': _ts(-1),
      },
      {
        'id': sid(),
        'jobId': jobGojek,
        'round': 1,
        'interviewType': 'Technical Test',
        'scheduledAt': _ts(4),
        'durationMinutes': 90,
        'location': 'Online',
        'meetingUrl': 'https://zoom.us/j/123456789',
        'interviewerName': 'Budi Santoso',
        'interviewerEmail': 'budi.santoso@example.com',
        'notes': 'Fokus ke desain API dan optimasi query.',
        'status': 'scheduled',
        'createdAt': _ts(-2),
      },
      {
        'id': sid(),
        'jobId': jobShopee,
        'round': 2,
        'interviewType': 'User Interview',
        'scheduledAt': _ts(-6),
        'durationMinutes': 60,
        'location': 'Kantor Shopee Jakarta',
        'meetingUrl': null,
        'interviewerName': 'Andi Pratama',
        'interviewerEmail': 'andi.pratama@example.com',
        'notes': 'Diskusi arsitektur mobile dan offering.',
        'status': 'completed',
        'createdAt': _ts(-8),
      },
    ]);

    _jobContacts.addAll([
      {
        'id': sid(),
        'jobId': jobTokopedia,
        'name': 'Rina Wijaya',
        'role': 'Tech Recruiter',
        'email': 'rina.wijaya@example.com',
        'phone': '+62 812-0000-0001',
        'linkedinUrl': 'https://www.linkedin.com/in/rina-wijaya',
        'notes': 'Responsif via LinkedIn.',
        'createdAt': _ts(-2),
      },
      {
        'id': sid(),
        'jobId': jobGojek,
        'name': 'Budi Santoso',
        'role': 'Engineering Manager',
        'email': 'budi.santoso@example.com',
        'phone': null,
        'linkedinUrl': 'https://www.linkedin.com/in/budi-santoso',
        'notes': 'Akan mengirim soal technical test.',
        'createdAt': _ts(-3),
      },
    ]);

    // --- Projects ------------------------------------------------------------
    final projectSuperApp = sid();
    final projectPortfolio = sid();
    final projectKasir = sid();
    final projectResep = sid();

    _projects.addAll([
      {
        'id': projectSuperApp,
        'name': 'Personal Super App',
        'description':
            'Aplikasi super pribadi dengan 9 modul untuk produktivitas, karier, dan pembelajaran.',
        'goal':
            'Menyelesaikan MVP mobile dan backend yang siap dipakai harian.',
        'status': 'active',
        'priority': 'high',
        'progress': '72.50',
        'startDate': _date(-30),
        'targetDate': _date(21),
        'techStack': ['Flutter', 'Next.js', 'PostgreSQL', 'Drizzle'],
        'gitRepository': 'https://github.com/PieByter/personal-super-app',
        'documentationUrl':
            'https://github.com/PieByter/personal-super-app#readme',
        'color': '#8B5CF6',
        'createdAt': _ts(-30),
        'updatedAt': _ts(-1),
      },
      {
        'id': projectPortfolio,
        'name': 'Portfolio Website',
        'description':
            'Website portofolio pribadi untuk menampilkan proyek dan pengalaman.',
        'goal': 'Rilis versi baru dengan studi kasus proyek.',
        'status': 'active',
        'priority': 'medium',
        'progress': '40.00',
        'startDate': _date(-14),
        'targetDate': _date(40),
        'techStack': ['Next.js', 'Tailwind CSS'],
        'gitRepository': 'https://github.com/PieByter/pietertanoto',
        'documentationUrl': null,
        'color': '#3B82F6',
        'createdAt': _ts(-14),
        'updatedAt': _ts(-2),
      },
      {
        'id': projectKasir,
        'name': 'Sistem Kasir Sederhana',
        'description':
            'Aplikasi kasir untuk warung dengan laporan penjualan harian.',
        'goal': 'Selesai dan bisa dipakai warung keluarga.',
        'status': 'completed',
        'priority': 'low',
        'progress': '100.00',
        'startDate': _date(-60),
        'targetDate': _date(-20),
        'techStack': ['Laravel', 'MySQL'],
        'gitRepository': null,
        'documentationUrl': null,
        'color': '#10B981',
        'createdAt': _ts(-60),
        'updatedAt': _ts(-20),
      },
      {
        'id': projectResep,
        'name': 'Aplikasi Resep Masakan',
        'description':
            'Aplikasi resep masakan Nusantara dengan fitur pencarian bahan.',
        'goal': 'Validasi ide dan desain awal.',
        'status': 'on_hold',
        'priority': 'low',
        'progress': '15.00',
        'startDate': _date(-45),
        'targetDate': _date(60),
        'techStack': ['Flutter', 'Firebase'],
        'gitRepository': null,
        'documentationUrl': null,
        'color': '#F59E0B',
        'createdAt': _ts(-45),
        'updatedAt': _ts(-30),
      },
    ]);

    final milestoneMvp = sid();
    final milestoneBeta = sid();
    final milestoneV1 = sid();
    final milestoneDomain = sid();
    final milestoneLaunch = sid();

    _projectMilestones.addAll([
      {
        'id': milestoneMvp,
        'projectId': projectSuperApp,
        'title': 'MVP Backend API',
        'description': 'Semua endpoint inti 9 modul berjalan dan teruji.',
        'dueDate': _date(-10),
        'completedAt': _ts(-10),
        'isCompleted': true,
        'createdAt': _ts(-28),
      },
      {
        'id': milestoneBeta,
        'projectId': projectSuperApp,
        'title': 'Rilis mobile beta',
        'description': 'Build beta bisa dicoba di Android dan web.',
        'dueDate': _date(7),
        'completedAt': null,
        'isCompleted': false,
        'createdAt': _ts(-14),
      },
      {
        'id': milestoneV1,
        'projectId': projectSuperApp,
        'title': 'Publikasi v1.0',
        'description': 'Rilis stabil pertama ke Play Store dan web.',
        'dueDate': _date(30),
        'completedAt': null,
        'isCompleted': false,
        'createdAt': _ts(-7),
      },
      {
        'id': milestoneDomain,
        'projectId': projectPortfolio,
        'title': 'Domain & hosting',
        'description': 'Siapkan domain dan deploy awal.',
        'dueDate': _date(-5),
        'completedAt': _ts(-5),
        'isCompleted': true,
        'createdAt': _ts(-12),
      },
      {
        'id': milestoneLaunch,
        'projectId': projectPortfolio,
        'title': 'Launch portfolio',
        'description': 'Publikasikan ke LinkedIn dan GitHub.',
        'dueDate': _date(35),
        'completedAt': null,
        'isCompleted': false,
        'createdAt': _ts(-3),
      },
    ]);

    _projectTasks.addAll([
      {
        'id': sid(),
        'projectId': projectSuperApp,
        'milestoneId': milestoneMvp,
        'title': 'Setup autentikasi JWT',
        'description': 'Login, register, refresh token, dan logout.',
        'status': 'done',
        'priority': 'high',
        'dueDate': _date(-25),
        'completedAt': _ts(-26),
        'tags': ['backend', 'auth'],
        'createdAt': _ts(-29),
        'updatedAt': _ts(-26),
      },
      {
        'id': sid(),
        'projectId': projectSuperApp,
        'milestoneId': milestoneMvp,
        'title': 'Bangun API modul journal',
        'description': 'CRUD entri jurnal beserta tag.',
        'status': 'done',
        'priority': 'medium',
        'dueDate': _date(-18),
        'completedAt': _ts(-19),
        'tags': ['backend'],
        'createdAt': _ts(-27),
        'updatedAt': _ts(-19),
      },
      {
        'id': sid(),
        'projectId': projectSuperApp,
        'milestoneId': milestoneBeta,
        'title': 'Integrasi dashboard mobile',
        'description': 'Hubungkan dashboard dengan data agregat dari API.',
        'status': 'in_progress',
        'priority': 'high',
        'dueDate': _date(2),
        'completedAt': null,
        'tags': ['mobile'],
        'createdAt': _ts(-10),
        'updatedAt': _ts(-1),
      },
      {
        'id': sid(),
        'projectId': projectSuperApp,
        'milestoneId': milestoneBeta,
        'title': 'Tambah unit test backend',
        'description': 'Lengkapi test untuk validasi dan helper.',
        'status': 'review',
        'priority': 'medium',
        'dueDate': _date(4),
        'completedAt': null,
        'tags': ['testing'],
        'createdAt': _ts(-8),
        'updatedAt': _ts(-1),
      },
      {
        'id': sid(),
        'projectId': projectSuperApp,
        'milestoneId': milestoneV1,
        'title': 'Buat landing page dokumentasi',
        'description': 'Halaman sederhana berisi fitur dan cara pakai.',
        'status': 'todo',
        'priority': 'low',
        'dueDate': _date(10),
        'completedAt': null,
        'tags': ['docs'],
        'createdAt': _ts(-6),
        'updatedAt': _ts(-6),
      },
      {
        'id': sid(),
        'projectId': projectPortfolio,
        'milestoneId': milestoneDomain,
        'title': 'Desain halaman hero',
        'description': 'Perkenalan singkat, foto, dan tautan sosial.',
        'status': 'done',
        'priority': 'medium',
        'dueDate': _date(-7),
        'completedAt': _ts(-7),
        'tags': ['ui'],
        'createdAt': _ts(-13),
        'updatedAt': _ts(-7),
      },
      {
        'id': sid(),
        'projectId': projectPortfolio,
        'milestoneId': milestoneLaunch,
        'title': 'Tulis studi kasus proyek',
        'description': 'Ringkas masalah, solusi, dan hasil tiap proyek.',
        'status': 'in_progress',
        'priority': 'medium',
        'dueDate': _date(8),
        'completedAt': null,
        'tags': ['konten'],
        'createdAt': _ts(-6),
        'updatedAt': _ts(-2),
      },
      {
        'id': sid(),
        'projectId': projectPortfolio,
        'milestoneId': milestoneLaunch,
        'title': 'Optimasi SEO',
        'description': 'Meta tag, sitemap, dan kecepatan halaman.',
        'status': 'todo',
        'priority': 'low',
        'dueDate': _date(14),
        'completedAt': null,
        'tags': ['seo'],
        'createdAt': _ts(-4),
        'updatedAt': _ts(-4),
      },
      {
        'id': sid(),
        'projectId': projectKasir,
        'milestoneId': null,
        'title': 'Rancangan database',
        'description': 'Tabel produk, transaksi, dan laporan.',
        'status': 'done',
        'priority': 'high',
        'dueDate': _date(-50),
        'completedAt': _ts(-50),
        'tags': ['database'],
        'createdAt': _ts(-58),
        'updatedAt': _ts(-50),
      },
      {
        'id': sid(),
        'projectId': projectKasir,
        'milestoneId': null,
        'title': 'Implementasi transaksi',
        'description': 'Keranjang, pembayaran, dan cetak struk.',
        'status': 'done',
        'priority': 'high',
        'dueDate': _date(-25),
        'completedAt': _ts(-25),
        'tags': ['backend'],
        'createdAt': _ts(-40),
        'updatedAt': _ts(-25),
      },
      {
        'id': sid(),
        'projectId': projectResep,
        'milestoneId': null,
        'title': 'Riset kebutuhan pengguna',
        'description': 'Wawancara singkat dan kumpulan resep favorit.',
        'status': 'todo',
        'priority': 'low',
        'dueDate': _date(20),
        'completedAt': null,
        'tags': ['riset'],
        'createdAt': _ts(-40),
        'updatedAt': _ts(-30),
      },
    ]);

    // --- Habits --------------------------------------------------------------
    final habitWater = sid();
    final habitExercise = sid();
    final habitCoding = sid();
    final habitReading = sid();
    final habitReview = sid();

    _habits.addAll([
      {
        'id': habitWater,
        'name': 'Minum Air 8 Gelas',
        'description': 'Minum air putih minimal 8 gelas setiap hari.',
        'icon': 'water_drop',
        'color': '#3B82F6',
        'targetValue': '8',
        'unit': 'gelas',
        'frequency': 'daily',
        'targetDays': [1, 2, 3, 4, 5, 6, 7],
        'reminderTime': '08:00:00',
        'isActive': true,
        'createdAt': _ts(-40),
        'updatedAt': _ts(-40),
      },
      {
        'id': habitExercise,
        'name': 'Olahraga Pagi',
        'description': 'Olahraga ringan 30 menit sebelum memulai aktivitas.',
        'icon': 'fitness_center',
        'color': '#F59E0B',
        'targetValue': '30',
        'unit': 'menit',
        'frequency': 'daily',
        'targetDays': [1, 2, 3, 4, 5, 6, 7],
        'reminderTime': '06:00:00',
        'isActive': true,
        'createdAt': _ts(-40),
        'updatedAt': _ts(-40),
      },
      {
        'id': habitCoding,
        'name': 'Belajar Coding',
        'description': 'Belajar atau membangun proyek minimal 1 jam.',
        'icon': 'code',
        'color': '#8B5CF6',
        'targetValue': '1',
        'unit': 'jam',
        'frequency': 'daily',
        'targetDays': [1, 2, 3, 4, 5, 6, 7],
        'reminderTime': '20:00:00',
        'isActive': true,
        'createdAt': _ts(-40),
        'updatedAt': _ts(-40),
      },
      {
        'id': habitReading,
        'name': 'Baca Buku',
        'description': 'Membaca buku minimal 20 halaman.',
        'icon': 'menu_book',
        'color': '#10B981',
        'targetValue': '20',
        'unit': 'halaman',
        'frequency': 'daily',
        'targetDays': [1, 2, 3, 4, 5, 6, 7],
        'reminderTime': '21:00:00',
        'isActive': true,
        'createdAt': _ts(-40),
        'updatedAt': _ts(-40),
      },
      {
        'id': habitReview,
        'name': 'Weekly Review',
        'description': 'Evaluasi target dan rencana minggu depan.',
        'icon': 'event_note',
        'color': '#EC4899',
        'targetValue': '1',
        'unit': 'x',
        'frequency': 'weekly',
        'targetDays': [7],
        'reminderTime': '19:00:00',
        'isActive': true,
        'createdAt': _ts(-40),
        'updatedAt': _ts(-40),
      },
    ]);

    void addLog(String habitId, int offsetDays, {String? notes, String? mood}) {
      _habitLogs.add({
        'id': sid(),
        'habitId': habitId,
        'logDate': _date(offsetDays),
        'value': '1',
        'notes': notes,
        'mood': mood,
        'createdAt': _ts(offsetDays),
      });
    }

    // Streak 10 hari termasuk hari ini.
    for (var offset = 0; offset >= -9; offset--) {
      addLog(habitWater, offset, mood: offset == 0 ? 'good' : null);
    }
    // Streak 5 hari kemarin, plus blok 6 hari sebelumnya.
    for (var offset = -1; offset >= -5; offset--) {
      addLog(habitExercise, offset);
    }
    for (var offset = -12; offset >= -17; offset--) {
      addLog(habitExercise, offset);
    }
    // Streak 3 hari terakhir, blok 7 hari, dan 3 hari lainnya.
    for (var offset = 0; offset >= -2; offset--) {
      addLog(habitCoding, offset,
          notes: offset == 0 ? 'Belajar Flutter BLoC' : null);
    }
    for (var offset = -4; offset >= -10; offset--) {
      addLog(habitCoding, offset);
    }
    for (var offset = -15; offset >= -17; offset--) {
      addLog(habitCoding, offset);
    }
    // Log setiap dua hari sekali.
    for (var offset = -1; offset >= -29; offset -= 2) {
      addLog(habitReading, offset,
          notes: offset == -1 ? 'Bab 3 selesai' : null);
    }
    // Log mingguan tiap 7 hari.
    for (var offset = -7; offset >= -28; offset -= 7) {
      addLog(habitReview, offset, notes: 'Review mingguan selesai');
    }

    _dailyMetrics.addAll([
      {
        'id': sid(),
        'metricDate': _date(0),
        'sleepHours': '7.5',
        'studyHours': '1.5',
        'codingHours': '4.0',
        'exerciseMinutes': 30,
        'readingMinutes': 25,
        'screenTimeMinutes': 180,
        'deepWorkHours': '2.5',
        'mood': 8,
        'energyLevel': 7,
        'notes': 'Hari yang cukup produktif.',
        'createdAt': _ts(0),
        'updatedAt': _ts(0),
      },
      {
        'id': sid(),
        'metricDate': _date(-1),
        'sleepHours': '7.0',
        'studyHours': '1.0',
        'codingHours': '3.5',
        'exerciseMinutes': 20,
        'readingMinutes': 15,
        'screenTimeMinutes': 210,
        'deepWorkHours': '2.0',
        'mood': 7,
        'energyLevel': 6,
        'notes': 'Kurang tidur sedikit, tapi tetap jalan.',
        'createdAt': _ts(-1),
        'updatedAt': _ts(-1),
      },
    ]);

    // --- Subscriptions -------------------------------------------------------
    final subNetflix = sid();
    final subSpotify = sid();
    final subCopilot = sid();
    final subGoogleOne = sid();
    final subCanva = sid();

    _subscriptions.addAll([
      {
        'id': subNetflix,
        'name': 'Netflix Premium',
        'description': 'Langganan streaming film dan serial.',
        'provider': 'Netflix',
        'category': 'Hiburan',
        'amount': '186000',
        'currency': 'IDR',
        'billingCycle': 'monthly',
        'nextRenewalDate': _date(5),
        'startDate': _date(-90),
        'paymentMethod': 'BCA Virtual Account',
        'isActive': true,
        'reminderDays': 3,
        'createdAt': _ts(-90),
        'updatedAt': _ts(-30),
      },
      {
        'id': subSpotify,
        'name': 'Spotify Family',
        'description': 'Langganan musik keluarga.',
        'provider': 'Spotify',
        'category': 'Hiburan',
        'amount': '99000',
        'currency': 'IDR',
        'billingCycle': 'monthly',
        'nextRenewalDate': _date(12),
        'startDate': _date(-60),
        'paymentMethod': 'GoPay',
        'isActive': true,
        'reminderDays': 2,
        'createdAt': _ts(-60),
        'updatedAt': _ts(-18),
      },
      {
        'id': subCopilot,
        'name': 'GitHub Copilot',
        'description': 'Asisten AI untuk coding di editor.',
        'provider': 'GitHub',
        'category': 'Produktivitas',
        'amount': '150000',
        'currency': 'IDR',
        'billingCycle': 'monthly',
        'nextRenewalDate': _date(8),
        'startDate': _date(-45),
        'paymentMethod': 'Kartu Kredit',
        'isActive': true,
        'reminderDays': 3,
        'createdAt': _ts(-45),
        'updatedAt': _ts(-22),
      },
      {
        'id': subGoogleOne,
        'name': 'Google One 100GB',
        'description': 'Penyimpanan cloud untuk backup foto.',
        'provider': 'Google',
        'category': 'Penyimpanan',
        'amount': '269000',
        'currency': 'IDR',
        'billingCycle': 'yearly',
        'nextRenewalDate': _date(60),
        'startDate': _date(-300),
        'paymentMethod': 'Google Play',
        'isActive': true,
        'reminderDays': 7,
        'createdAt': _ts(-300),
        'updatedAt': _ts(-300),
      },
      {
        'id': subCanva,
        'name': 'Canva Pro',
        'description': 'Desain grafis untuk konten dan presentasi.',
        'provider': 'Canva',
        'category': 'Desain',
        'amount': '129000',
        'currency': 'IDR',
        'billingCycle': 'monthly',
        'nextRenewalDate': null,
        'startDate': _date(-120),
        'paymentMethod': 'Kartu Kredit',
        'isActive': false,
        'reminderDays': 3,
        'createdAt': _ts(-120),
        'updatedAt': _ts(-15),
      },
    ]);

    _subscriptionPayments.addAll([
      {
        'id': sid(),
        'subscriptionId': subNetflix,
        'amount': '186000',
        'paymentDate': _date(-30),
        'notes': 'Tagihan bulanan',
        'createdAt': _ts(-30),
      },
      {
        'id': sid(),
        'subscriptionId': subNetflix,
        'amount': '186000',
        'paymentDate': _date(-60),
        'notes': 'Tagihan bulanan',
        'createdAt': _ts(-60),
      },
      {
        'id': sid(),
        'subscriptionId': subNetflix,
        'amount': '186000',
        'paymentDate': _date(-90),
        'notes': 'Tagihan bulanan',
        'createdAt': _ts(-90),
      },
      {
        'id': sid(),
        'subscriptionId': subSpotify,
        'amount': '99000',
        'paymentDate': _date(-12),
        'notes': 'Perpanjangan bulanan',
        'createdAt': _ts(-12),
      },
      {
        'id': sid(),
        'subscriptionId': subCopilot,
        'amount': '150000',
        'paymentDate': _date(-8),
        'notes': null,
        'createdAt': _ts(-8),
      },
    ]);

    // --- Inventory -----------------------------------------------------------
    final catElectronics = sid();
    final catFurniture = sid();
    final catClothing = sid();
    final catDocuments = sid();

    _inventoryCategories.addAll([
      {
        'id': catElectronics,
        'name': 'Elektronik',
        'description': 'Perangkat elektronik dan gadget.',
        'icon': 'devices',
        'createdAt': _ts(-50),
      },
      {
        'id': catFurniture,
        'name': 'Furniture',
        'description': 'Perabot rumah dan meja kerja.',
        'icon': 'chair',
        'createdAt': _ts(-50),
      },
      {
        'id': catClothing,
        'name': 'Pakaian',
        'description': 'Pakaian dan aksesoris.',
        'icon': 'checkroom',
        'createdAt': _ts(-50),
      },
      {
        'id': catDocuments,
        'name': 'Dokumen',
        'description': 'Dokumen penting dan arsip.',
        'icon': 'description',
        'createdAt': _ts(-50),
      },
    ]);

    _inventory.addAll([
      {
        'id': sid(),
        'categoryId': catElectronics,
        'name': 'MacBook Pro 14 inci',
        'description': 'Laptop utama untuk kerja dan coding.',
        'brand': 'Apple',
        'model': 'MacBook Pro M3',
        'serialNumber': 'C02DEMO12345',
        'purchaseDate': _date(-120),
        'purchasePrice': '24999000',
        'currentValue': '21500000',
        'condition': 'excellent',
        'location': 'Meja Kerja',
        'warrantyExpiry': _date(245),
        'tags': ['laptop', 'kerja'],
        'photoUrls': null,
        'isActive': true,
        'createdAt': _ts(-120),
        'updatedAt': _ts(-120),
      },
      {
        'id': sid(),
        'categoryId': catElectronics,
        'name': 'iPhone 15',
        'description': 'Ponsel harian.',
        'brand': 'Apple',
        'model': 'iPhone 15 128GB',
        'serialNumber': 'DEMOIPHONE15',
        'purchaseDate': _date(-200),
        'purchasePrice': '12999000',
        'currentValue': '10500000',
        'condition': 'good',
        'location': 'Tas',
        'warrantyExpiry': _date(120),
        'tags': ['hp'],
        'photoUrls': null,
        'isActive': true,
        'createdAt': _ts(-200),
        'updatedAt': _ts(-200),
      },
      {
        'id': sid(),
        'categoryId': catElectronics,
        'name': 'Monitor LG 27 inci',
        'description': 'Monitor eksternal untuk meja kerja.',
        'brand': 'LG',
        'model': '27UP850',
        'serialNumber': 'DEMOLG27',
        'purchaseDate': _date(-300),
        'purchasePrice': '5200000',
        'currentValue': '3800000',
        'condition': 'good',
        'location': 'Meja Kerja',
        'warrantyExpiry': _date(30),
        'tags': ['monitor', 'kerja'],
        'photoUrls': null,
        'isActive': true,
        'createdAt': _ts(-300),
        'updatedAt': _ts(-300),
      },
      {
        'id': sid(),
        'categoryId': catFurniture,
        'name': 'Meja Belajar',
        'description': 'Meja kerja kayu dengan laci.',
        'brand': 'IKEA',
        'model': 'Micke',
        'serialNumber': null,
        'purchaseDate': _date(-250),
        'purchasePrice': '1500000',
        'currentValue': '1200000',
        'condition': 'good',
        'location': 'Kamar',
        'warrantyExpiry': null,
        'tags': ['furniture'],
        'photoUrls': null,
        'isActive': true,
        'createdAt': _ts(-250),
        'updatedAt': _ts(-250),
      },
      {
        'id': sid(),
        'categoryId': catClothing,
        'name': 'Jaket Kulit',
        'description': 'Jaket kulit cokelat untuk acara formal.',
        'brand': null,
        'model': null,
        'serialNumber': null,
        'purchaseDate': _date(-400),
        'purchasePrice': '850000',
        'currentValue': '600000',
        'condition': 'fair',
        'location': 'Lemari',
        'warrantyExpiry': null,
        'tags': ['jaket'],
        'photoUrls': null,
        'isActive': true,
        'createdAt': _ts(-400),
        'updatedAt': _ts(-400),
      },
    ]);

    // --- Bookmarks -----------------------------------------------------------
    final colFlutter = sid();
    final colBackend = sid();
    final colCareer = sid();

    _bookmarkCollections.addAll([
      {
        'id': colFlutter,
        'name': 'Belajar Flutter',
        'description': 'Dokumentasi dan tutorial Flutter.',
        'color': '#3B82F6',
        'icon': 'phone_android',
        'parentId': null,
        'createdAt': _ts(-25),
      },
      {
        'id': colBackend,
        'name': 'Backend & Database',
        'description': 'Referensi backend, ORM, dan database.',
        'color': '#8B5CF6',
        'icon': 'storage',
        'parentId': null,
        'createdAt': _ts(-20),
      },
      {
        'id': colCareer,
        'name': 'Karier & Lamaran',
        'description': 'Sumber daya untuk mencari kerja.',
        'color': '#EC4899',
        'icon': 'work',
        'parentId': null,
        'createdAt': _ts(-15),
      },
    ]);

    _bookmarks.addAll([
      {
        'id': sid(),
        'collectionId': colFlutter,
        'title': 'Dokumentasi Resmi Flutter',
        'url': 'https://docs.flutter.dev',
        'description': 'Panduan lengkap pengembangan aplikasi Flutter.',
        'notes': 'Mulai dari bagian state management.',
        'status': 'reading',
        'rating': 5,
        'isFavorite': true,
        'tags': ['flutter', 'dokumentasi'],
        'createdAt': _ts(-20),
        'updatedAt': _ts(-2),
      },
      {
        'id': sid(),
        'collectionId': colFlutter,
        'title': 'BLoC Library Documentation',
        'url': 'https://bloclibrary.dev',
        'description': 'Referensi pola BLoC untuk Flutter dan Dart.',
        'notes': null,
        'status': 'unread',
        'rating': null,
        'isFavorite': false,
        'tags': ['flutter', 'state-management'],
        'createdAt': _ts(-15),
        'updatedAt': _ts(-15),
      },
      {
        'id': sid(),
        'collectionId': colBackend,
        'title': 'Drizzle ORM Docs',
        'url': 'https://orm.drizzle.team',
        'description': 'Dokumentasi ORM TypeScript yang ringan.',
        'notes': 'Cek bagian migrasi dan relasi.',
        'status': 'reading',
        'rating': 4,
        'isFavorite': false,
        'tags': ['database', 'typescript'],
        'createdAt': _ts(-12),
        'updatedAt': _ts(-3),
      },
      {
        'id': sid(),
        'collectionId': colBackend,
        'title': 'PostgreSQL Wiki',
        'url': 'https://wiki.postgresql.org',
        'description': 'Kumpulan tips performa dan administrasi PostgreSQL.',
        'notes': null,
        'status': 'unread',
        'rating': null,
        'isFavorite': false,
        'tags': ['database'],
        'createdAt': _ts(-9),
        'updatedAt': _ts(-9),
      },
      {
        'id': sid(),
        'collectionId': colCareer,
        'title': 'Roadmap Backend Developer',
        'url': 'https://roadmap.sh/backend',
        'description': 'Peta belajar menjadi backend developer.',
        'notes': 'Tandai topik yang sudah dikuasai.',
        'status': 'completed',
        'rating': 5,
        'isFavorite': true,
        'tags': ['karier', 'backend'],
        'createdAt': _ts(-7),
        'updatedAt': _ts(-1),
      },
    ]);
  }
}
