import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../models/user.dart';
import '../models/election.dart';

class ApiService {
  // For Android emulator
  static const String baseUrl = 'http://10.0.2.2:5000/api';
  // For Windows/Web
  // static const String baseUrl = 'http://localhost:5000/api';
  
  Future<String?> _getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('token');
  }
  
  Future<void> _setToken(String token) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('token', token);
  }
  
  Future<Map<String, dynamic>> _request(
    String endpoint, {
    String method = 'GET',
    Map<String, dynamic>? body,
    bool requireAuth = true,
  }) async {
    final url = Uri.parse('$baseUrl$endpoint');
    final headers = {'Content-Type': 'application/json'};
    
    if (requireAuth) {
      final token = await _getToken();
      if (token != null) {
        headers['Authorization'] = 'Bearer $token';
      } else {
        throw Exception('Authentication required');
      }
    }
    
    http.Response response;
    try {
      switch (method) {
        case 'POST':
          response = await http.post(url, headers: headers, body: jsonEncode(body));
          break;
        case 'PUT':
          response = await http.put(url, headers: headers, body: jsonEncode(body));
          break;
        default:
          response = await http.get(url, headers: headers);
      }
      
      final data = jsonDecode(response.body);
      if (response.statusCode >= 200 && response.statusCode < 300) {
        return data;
      }
      throw Exception(data['error'] ?? 'Request failed');
    } catch (e) {
      throw Exception(e.toString());
    }
  }
  
  // ==================== AUTH METHODS ====================
  
  Future<User> loginUser(String email, String password) async {
    final data = await _request(
      '/users/login',
      method: 'POST',
      body: {'email': email, 'password': password},
      requireAuth: false,
    );
    
    if (data['success']) {
      await _setToken(data['data']['token']);
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('user', jsonEncode(data['data']));
      return User.fromJson(data['data']);
    }
    throw Exception('Login failed');
  }
  
  Future<User> loginAdmin(String email, String password) async {
    final data = await _request(
      '/admin/login',
      method: 'POST',
      body: {'email': email, 'password': password},
      requireAuth: false,
    );
    
    if (data['success']) {
      await _setToken(data['data']['token']);
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('user', jsonEncode(data['data']));
      return User.fromJson(data['data']);
    }
    throw Exception('Login failed');
  }
  
  Future<User> registerUser(String name, String email, String password) async {
    final data = await _request(
      '/users/register',
      method: 'POST',
      body: {'name': name, 'email': email, 'password': password},
      requireAuth: false,
    );
    
    if (data['success']) {
      await _setToken(data['data']['token']);
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('user', jsonEncode(data['data']));
      return User.fromJson(data['data']);
    }
    throw Exception('Registration failed');
  }
  
  // ==================== USER METHODS ====================
  
  Future<List<Election>> getActiveElections() async {
    final data = await _request('/users/elections/active');
    if (data['success']) {
      return (data['data'] as List)
          .map((e) => Election.fromJson(e, hasVoted: e['hasVoted'] ?? false))
          .toList();
    }
    throw Exception('Failed to get elections');
  }
  
  Future<void> castVote(String electionId, String candidateId) async {
    await _request(
      '/users/vote',
      method: 'POST',
      body: {'electionId': electionId, 'candidateId': candidateId},
    );
  }
  
  // ==================== ADMIN METHODS ====================
  
  Future<Map<String, dynamic>> getDashboardStats() async {
    final data = await _request('/admin/dashboard');
    if (data['success']) {
      return data['data'];
    }
    throw Exception('Failed to get stats');
  }
  
  Future<Map<String, dynamic>> createElection(Map<String, dynamic> electionData) async {
    final data = await _request('/admin/elections', method: 'POST', body: electionData);
    if (data['success']) {
      return data['data'];
    }
    throw Exception('Failed to create election');
  }
  
  // ✅ ADD THIS METHOD - Fixes the error!
  Future<List<Election>> getAllElections({String? status}) async {
    final endpoint = status != null 
        ? '/admin/elections?status=$status' 
        : '/admin/elections';
    final data = await _request(endpoint);
    
    if (data['success']) {
      return (data['data'] as List)
          .map((e) => Election.fromJson(e))
          .toList();
    }
    throw Exception('Failed to get elections');
  }
  
  Future<Map<String, dynamic>> getElectionResults(String electionId) async {
    final data = await _request('/admin/elections/$electionId/results');
    if (data['success']) {
      return data['data'];
    }
    throw Exception('Failed to get results');
  }
  
  // ==================== LOGOUT ====================
  
  Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('token');
    await prefs.remove('user');
  }
  
  // ==================== CHECK AUTH STATUS ====================
  
  Future<bool> isLoggedIn() async {
    final token = await _getToken();
    return token != null;
  }
  
  Future<User?> getStoredUser() async {
    final prefs = await SharedPreferences.getInstance();
    final userString = prefs.getString('user');
    if (userString != null) {
      return User.fromJson(jsonDecode(userString));
    }
    return null;
  }
}