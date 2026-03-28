import 'package:flutter/material.dart';
import '../../services/api_service.dart';
import '../../models/election.dart';

class ElectionResultsScreen extends StatefulWidget {
  const ElectionResultsScreen({Key? key}) : super(key: key);

  @override
  State<ElectionResultsScreen> createState() => _ElectionResultsScreenState();
}

class _ElectionResultsScreenState extends State<ElectionResultsScreen> {
  final ApiService _apiService = ApiService();
  List<Election> _elections = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadElections();
  }

  Future<void> _loadElections() async {
    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final data = await _apiService.getAllElections();
      setState(() {
        _elections = data;
        _loading = false;
      });
    } catch (e) {
      setState(() {
        _error = e.toString();
        _loading = false;
      });
    }
  }

  Future<void> _viewResults(String electionId) async {
    showDialog(
      context: context,
      builder: (context) => FutureBuilder(
        future: _apiService.getElectionResults(electionId),
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }
          if (snapshot.hasError) {
            return AlertDialog(
              title: const Text('Error'),
              content: Text(snapshot.error.toString()),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(context),
                  child: const Text('OK'),
                ),
              ],
            );
          }
          final results = snapshot.data;
          return AlertDialog(
            title: Text(results?['election']['title'] ?? 'Results'),
            content: SizedBox(
              width: 300,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text('Total Votes: ${results?['election']['totalVotes'] ?? 0}'),
                  const SizedBox(height: 16),
                  ...(results?['candidates'] as List? ?? []).map((candidate) => Padding(
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Text(
                            candidate['name'],
                            style: const TextStyle(fontWeight: FontWeight.bold),
                          ),
                        ),
                        Text('${candidate['voteCount']} votes (${candidate['percentage']}%)'),
                      ],
                    ),
                  )),
                ],
              ),
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(context),
                child: const Text('Close'),
              ),
            ],
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Election Results'),
        backgroundColor: Colors.blue.shade700,
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.error_outline, size: 64, color: Colors.red),
                      const SizedBox(height: 16),
                      Text(_error!),
                      const SizedBox(height: 16),
                      ElevatedButton(
                        onPressed: _loadElections,
                        child: const Text('Retry'),
                      ),
                    ],
                  ),
                )
              : ListView.builder(
                  padding: const EdgeInsets.all(16),
                  itemCount: _elections.length,
                  itemBuilder: (context, index) {
                    final election = _elections[index];
                    return Card(
                      margin: const EdgeInsets.only(bottom: 12),
                      child: ListTile(
                        title: Text(election.title),
                        subtitle: Text('Status: ${election.status} • Votes: ${election.totalVotes}'),
                        trailing: const Icon(Icons.chevron_right),
                        onTap: () => _viewResults(election.id),
                      ),
                    );
                  },
                ),
    );
  }
}