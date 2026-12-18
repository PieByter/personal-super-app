import 'package:flutter_test/flutter_test.dart';
import 'package:personal_super_app/core/constants.dart';
import 'package:personal_super_app/data/demo_api.dart';
import 'package:personal_super_app/domain/models/bookmark.dart';
import 'package:personal_super_app/domain/models/bookmark_collection.dart';
import 'package:personal_super_app/domain/models/bug.dart';
import 'package:personal_super_app/domain/models/contact.dart';
import 'package:personal_super_app/domain/models/daily_metric.dart';
import 'package:personal_super_app/domain/models/dashboard.dart';
import 'package:personal_super_app/domain/models/habit.dart';
import 'package:personal_super_app/domain/models/habit_log.dart';
import 'package:personal_super_app/domain/models/interview.dart';
import 'package:personal_super_app/domain/models/inventory.dart';
import 'package:personal_super_app/domain/models/inventory_category.dart';
import 'package:personal_super_app/domain/models/job.dart';
import 'package:personal_super_app/domain/models/journal.dart';
import 'package:personal_super_app/domain/models/journal_tag.dart';
import 'package:personal_super_app/domain/models/milestone.dart';
import 'package:personal_super_app/domain/models/payment.dart';
import 'package:personal_super_app/domain/models/project.dart';
import 'package:personal_super_app/domain/models/subscription.dart';
import 'package:personal_super_app/domain/models/task.dart';
import 'package:personal_super_app/domain/models/user.dart';

void main() {
  final api = DemoApi.instance;

  Future<dynamic> get(String path) =>
      api.request('GET', '${ApiConstants.baseUrl}$path');

  String today() {
    final now = DateTime.now();
    return '${now.year.toString().padLeft(4, '0')}-'
        '${now.month.toString().padLeft(2, '0')}-'
        '${now.day.toString().padLeft(2, '0')}';
  }

  test('serves all module lists that parse into their models', () async {
    final dashboard = DashboardData.fromJson(
      await get('/dashboard') as Map<String, dynamic>,
    );
    expect(dashboard.projects.total, greaterThan(0));
    expect(dashboard.habits, isNotEmpty);
    expect(dashboard.subscriptions.monthlyCost, isNotEmpty);

    final user = User.fromJson(await get('/profile') as Map<String, dynamic>);
    expect(user.email, 'demo@example.com');

    final journal = (await get('/journal') as List)
        .map((e) => JournalEntry.fromJson(e as Map<String, dynamic>))
        .toList();
    expect(journal, isNotEmpty);

    final tags = (await get('/journal/tags') as List)
        .map((e) => JournalTag.fromJson(e as Map<String, dynamic>))
        .toList();
    expect(tags, isNotEmpty);

    final bugs = (await get('/bugs') as List)
        .map((e) => BugEntry.fromJson(e as Map<String, dynamic>))
        .toList();
    expect(bugs, isNotEmpty);

    final jobs = (await get('/jobs') as List)
        .map((e) => JobApplication.fromJson(e as Map<String, dynamic>))
        .toList();
    expect(jobs, isNotEmpty);

    final websites = (await get('/jobs/websites') as List)
        .map((e) => JobWebsite.fromJson(e as Map<String, dynamic>))
        .toList();
    expect(websites.any((w) => w.totalApplications > 0), isTrue);

    final firstJob = jobs.first;
    final interviews =
        (await get('/jobs/interviews?jobId=${firstJob.id}') as List)
            .map((e) => Interview.fromJson(e as Map<String, dynamic>))
            .toList();
    expect(interviews, isA<List<Interview>>());

    final contacts = (await get('/jobs/contacts?jobId=${firstJob.id}') as List)
        .map((e) => JobContact.fromJson(e as Map<String, dynamic>))
        .toList();
    expect(contacts, isA<List<JobContact>>());

    final jobStats = await get('/jobs/stats') as Map<String, dynamic>;
    expect(jobStats['total'], jobs.length);
    expect(jobStats['responseRate'], isA<int>());

    final projects = (await get('/projects') as List)
        .map((e) => Project.fromJson(e as Map<String, dynamic>))
        .toList();
    expect(projects, isNotEmpty);

    final projectId = projects.first.id;
    final tasks = (await get('/projects/tasks?projectId=$projectId') as List)
        .map((e) => ProjectTask.fromJson(e as Map<String, dynamic>))
        .toList();
    expect(tasks, isNotEmpty);

    final milestones =
        (await get('/projects/milestones?projectId=$projectId') as List)
            .map((e) => Milestone.fromJson(e as Map<String, dynamic>))
            .toList();
    expect(milestones, isNotEmpty);

    final habits = (await get('/habits') as List)
        .map((e) => Habit.fromJson(e as Map<String, dynamic>))
        .toList();
    expect(habits, isNotEmpty);

    final habitId = habits.first.id;
    final logs = (await get('/habits/logs?habitId=$habitId') as List)
        .map((e) => HabitLog.fromJson(e as Map<String, dynamic>))
        .toList();
    expect(logs, isNotEmpty);

    final metric = DailyMetric.fromJson(
      await get('/habits/metrics?date=${today()}') as Map<String, dynamic>,
    );
    expect(metric.metricDate, today());

    final habitStats = await get('/habits/stats') as List;
    expect(habitStats, isNotEmpty);
    expect((habitStats.first as Map)['currentStreak'], isA<int>());

    final subscriptions = (await get('/subscriptions') as List)
        .map((e) => Subscription.fromJson(e as Map<String, dynamic>))
        .toList();
    expect(subscriptions, isNotEmpty);

    final payments = (await get(
      '/subscriptions/payments?subscriptionId=${subscriptions.first.id}',
    ) as List)
        .map((e) => SubscriptionPayment.fromJson(e as Map<String, dynamic>))
        .toList();
    expect(payments, isNotEmpty);

    final items = (await get('/inventory') as List)
        .map((e) => InventoryItem.fromJson(e as Map<String, dynamic>))
        .toList();
    expect(items, isNotEmpty);

    final categories = (await get('/inventory/categories') as List)
        .map((e) => InventoryCategory.fromJson(e as Map<String, dynamic>))
        .toList();
    expect(categories, isNotEmpty);

    final bookmarks = (await get('/bookmarks') as List)
        .map((e) => Bookmark.fromJson(e as Map<String, dynamic>))
        .toList();
    expect(bookmarks, isNotEmpty);

    final collections = (await get('/bookmarks/collections') as List)
        .map((e) => BookmarkCollection.fromJson(e as Map<String, dynamic>))
        .toList();
    expect(collections, isNotEmpty);

    final exportJson = await get('/export?format=json') as Map<String, dynamic>;
    expect(exportJson['profile'], isA<Map<String, dynamic>>());

    final exportCsv = await get('/export?format=csv') as String;
    expect(exportCsv, contains('section,count'));
  });

  test('supports create, update and delete in memory', () async {
    final base = ApiConstants.baseUrl;

    // Journal CRUD
    final created = await api.request('POST', '$base/journal', body: {
      'title': 'Catatan demo baru',
      'projectName': 'Demo',
    }) as Map<String, dynamic>;
    final journalId = created['id'] as String;
    expect(created['isFavorite'], isFalse);

    var entries = await get('/journal') as List;
    expect(entries.any((e) => e['id'] == journalId), isTrue);

    final updated = await api.request(
      'PUT',
      '$base/journal?id=$journalId',
      body: {'title': 'Catatan demo diperbarui'},
    ) as Map<String, dynamic>;
    expect(updated['title'], 'Catatan demo diperbarui');

    await api.request('DELETE', '$base/journal?id=$journalId');
    entries = await get('/journal') as List;
    expect(entries.any((e) => e['id'] == journalId), isFalse);

    // Habits log is upserted per habit + date
    final habits = await get('/habits') as List;
    final habitId = (habits.first as Map)['id'] as String;
    final date = today();
    await api.request('POST', '$base/habits/logs', body: {
      'habitId': habitId,
      'logDate': date,
      'value': '2',
    });
    await api.request('POST', '$base/habits/logs', body: {
      'habitId': habitId,
      'logDate': date,
      'value': '3',
    });
    final logs = await get('/habits/logs?habitId=$habitId') as List;
    final todayLogs = logs.where((l) => (l as Map)['logDate'] == date).toList();
    expect(todayLogs, hasLength(1));
    expect((todayLogs.first as Map)['value'], '3');

    // Daily metrics create + update
    final metric = await api.request('POST', '$base/habits/metrics', body: {
      'metricDate': '2000-01-01',
      'sleepHours': '6.5',
      'mood': 7,
    }) as Map<String, dynamic>;
    expect(metric['metricDate'], '2000-01-01');
    await api.request(
      'PUT',
      '$base/habits/metrics?id=${metric['id']}',
      body: {'metricDate': '2000-01-01', 'notes': 'Diperbarui'},
    );
    final fetched =
        await get('/habits/metrics?date=2000-01-01') as Map<String, dynamic>;
    expect(fetched['notes'], 'Diperbarui');

    // Profile update
    await api.request('PUT', '$base/profile', body: {'fullName': 'Demo Baru'});
    final profile = await get('/profile') as Map<String, dynamic>;
    expect(profile['fullName'], 'Demo Baru');

    // Job websites CRUD and delete cleans up job references
    final website = await api.request('POST', '$base/jobs/websites', body: {
      'name': 'Demo Jobs',
      'status': 'active',
    }) as Map<String, dynamic>;
    final websiteId = website['id'] as String;
    final job = await api.request('POST', '$base/jobs', body: {
      'companyName': 'Demo Corp',
      'position': 'Engineer',
      'applicationDate': date,
      'websiteId': websiteId,
    }) as Map<String, dynamic>;
    await api.request('DELETE', '$base/jobs/websites?id=$websiteId');
    final jobs = await get('/jobs') as List;
    final storedJob =
        jobs.firstWhere((j) => (j as Map)['id'] == job['id']) as Map;
    expect(storedJob['websiteId'], isNull);
  });

  test('throws a clear error for unsupported endpoints', () async {
    await expectLater(
      get('/does-not-exist'),
      throwsA(isA<Exception>()),
    );
  });
}
