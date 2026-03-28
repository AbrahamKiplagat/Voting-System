import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

class Election {
  final String id;
  final String title;
  final String description;
  final DateTime startDate;
  final DateTime endDate;
  final String status;
  final List<Candidate> candidates;
  final int totalVotes;
  final bool hasVoted;
  final bool resultsPublished;

  Election({
    required this.id,
    required this.title,
    required this.description,
    required this.startDate,
    required this.endDate,
    required this.status,
    required this.candidates,
    required this.totalVotes,
    required this.hasVoted,
    required this.resultsPublished,
  });

  factory Election.fromJson(Map<String, dynamic> json, {bool hasVoted = false}) {
    return Election(
      id: json['_id'] ?? '',
      title: json['title'] ?? '',
      description: json['description'] ?? '',
      startDate: DateTime.parse(json['startDate'] ?? DateTime.now().toIso8601String()),
      endDate: DateTime.parse(json['endDate'] ?? DateTime.now().toIso8601String()),
      status: json['status'] ?? 'draft',
      candidates: (json['candidates'] as List?)
          ?.map((c) => Candidate.fromJson(c))
          .toList() ?? [],
      totalVotes: json['totalVotes'] ?? 0,
      hasVoted: hasVoted,
      resultsPublished: json['resultsPublished'] ?? false,
    );
  }

  bool get isActive => status == 'active';
  bool get isUpcoming => status == 'upcoming';
  bool get isCompleted => status == 'completed';
  
  String get formattedStartDate {
    final formatter = DateFormat('MMM dd, yyyy • hh:mm a');
    return formatter.format(startDate);
  }
  
  String get formattedEndDate {
    final formatter = DateFormat('MMM dd, yyyy • hh:mm a');
    return formatter.format(endDate);
  }
  
  String get timeRemaining {
    if (isCompleted) return 'Ended';
    final now = DateTime.now();
    if (isUpcoming) {
      final diff = startDate.difference(now);
      if (diff.inDays > 0) return 'Starts in ${diff.inDays}d';
      if (diff.inHours > 0) return 'Starts in ${diff.inHours}h';
      return 'Starts soon';
    }
    final diff = endDate.difference(now);
    if (diff.inDays > 0) return '${diff.inDays}d left';
    if (diff.inHours > 0) return '${diff.inHours}h left';
    if (diff.inMinutes > 0) return '${diff.inMinutes}m left';
    return 'Ending soon';
  }
  
  Color get statusColor {
    switch (status) {
      case 'active': return const Color(0xFF4CAF50);
      case 'upcoming': return const Color(0xFFFF9800);
      case 'completed': return const Color(0xFF2196F3);
      default: return Colors.grey;
    }
  }
}

class Candidate {
  final String id;
  final String name;
  final String party;
  final String bio;
  final String imageUrl;
  final int voteCount;
  final double percentage;

  Candidate({
    required this.id,
    required this.name,
    required this.party,
    required this.bio,
    required this.imageUrl,
    required this.voteCount,
    required this.percentage,
  });

  factory Candidate.fromJson(Map<String, dynamic> json) {
    return Candidate(
      id: json['_id'] ?? '',
      name: json['name'] ?? '',
      party: json['party'] ?? '',
      bio: json['bio'] ?? '',
      imageUrl: json['imageUrl'] ?? '',
      voteCount: json['voteCount'] ?? 0,
      percentage: (json['percentage'] ?? 0).toDouble(),
    );
  }
}