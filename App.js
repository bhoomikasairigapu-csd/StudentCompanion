import 'react-native-gesture-handler';
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import LoginScreen from './LoginScreen';

const Tab = createBottomTabNavigator();

const DEFAULT_SUBJECTS = [
  { name: 'Mathematics', present: 24, total: 30 },
  { name: 'Computer Networks', present: 26, total: 30 },
  { name: 'Machine Learning', present: 22, total: 28 },
  { name: 'Software Engineering', present: 25, total: 30 },
  { name: 'Internet of Things', present: 20, total: 25 },
];

const DEFAULT_PROFILE = {
  name: 'Bhoomika',
  branch: 'B.Tech CSE - Data Science',
  college: 'KIET',
  year: '2028',
};

const DEFAULT_TASKS = [
  { id: '1', title: 'Complete ML Lab Record', done: false },
  { id: '2', title: 'Revise Computer Networks Unit 3', done: false },
];

function getAttendanceStatus(present, total) {
  if (total === 0) {
    return { percent: 0, isSafe: true, message: 'No classes recorded yet' };
  }
  const percent = Math.round((present / total) * 100);
  if (present / total >= 0.75) {
    const canBunk = Math.floor(present / 0.75 - total);
    return {
      percent,
      isSafe: true,
      message:
        canBunk > 0
          ? `Safe! You can bunk ${canBunk} ${canBunk === 1 ? 'class' : 'classes'}`
          : 'On track! Attend the next class to stay safe',
    };
  } else {
    const needToAttend = Math.ceil(3 * total - 4 * present);
    return {
      percent,
      isSafe: false,
      message: `Low! Attend next ${needToAttend} ${needToAttend === 1 ? 'class' : 'classes'} for 75%`,
    };
  }
}

function HomeScreen({ navigation, subjects, profile, tasks }) {
  const totalPresent = subjects.reduce((sum, s) => sum + s.present, 0);
  const totalClasses = subjects.reduce((sum, s) => sum + s.total, 0);
  const overall = getAttendanceStatus(totalPresent, totalClasses);
  const pendingTasks = tasks.filter(t => !t.done).length;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Student Companion 🎓</Text>
      <Text style={styles.welcome}>Welcome back, {profile.name || 'Student'}!</Text>

      <View style={styles.card}>
        <Text style={styles.title}>Overall Attendance</Text>
        <Text
          style={[
            styles.percentage,
            { color: overall.isSafe ? '#16A34A' : '#DC2626' },
          ]}>
          {overall.percent}%
        </Text>
        <Text style={styles.subText}>
          {totalPresent} / {totalClasses} Classes Attended
        </Text>
        <Text
          style={[
            styles.statusText,
            { color: overall.isSafe ? '#15803D' : '#B91C1C' },
          ]}>
          {overall.message}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Pending Tasks 📝</Text>
        <Text style={styles.subText}>
          {pendingTasks === 0
            ? 'All caught up! No pending tasks.'
            : `You have ${pendingTasks} pending ${pendingTasks === 1 ? 'task' : 'tasks'}.`}
        </Text>
        <TouchableOpacity
          style={[styles.button, { marginTop: 10, alignSelf: 'flex-start' }]}
          onPress={() => navigation.navigate('Tasks')}>
          <Text style={styles.white}>View Tasks</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={[styles.button, { alignItems: 'center', marginRight: 0 }]}
        onPress={() => navigation.navigate('Attendance')}>
        <Text style={styles.white}>Manage Attendance</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function AttendanceScreen({
  subjects,
  updateAttendance,
  addSubject,
  deleteSubject,
}) {
  const [newSubject, setNewSubject] = useState('');

  const handleAdd = () => {
    const trimmed = newSubject.trim();
    if (!trimmed) return;
    addSubject(trimmed);
    setNewSubject('');
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>My Attendance</Text>

      <View style={styles.addRow}>
        <TextInput
          style={styles.input}
          placeholder="Add new subject..."
          value={newSubject}
          onChangeText={setNewSubject}
        />
        <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
          <Text style={styles.white}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {subjects.map((s, i) => {
        const status = getAttendanceStatus(s.present, s.total);
        return (
          <View style={styles.card} key={`${s.name}-${i}`}>
            <View style={styles.cardHeader}>
              <Text style={styles.title}>{s.name}</Text>
              <Text
                style={[
                  styles.badge,
                  {
                    backgroundColor: status.isSafe ? '#DCFCE7' : '#FEE2E2',
                    color: status.isSafe ? '#15803D' : '#B91C1C',
                  },
                ]}>
                {status.percent}%
              </Text>
            </View>

            <Text style={styles.subText}>
              {s.present} / {s.total} Classes
            </Text>
            <Text
              style={[
                styles.statusText,
                { color: status.isSafe ? '#15803D' : '#B91C1C' },
              ]}>
              {status.message}
            </Text>

            <View style={styles.row}>
              <TouchableOpacity
                style={styles.button}
                onPress={() => updateAttendance(i, true)}>
                <Text style={styles.white}>Present</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, { backgroundColor: '#DC2626' }]}
                onPress={() => updateAttendance(i, false)}>
                <Text style={styles.white}>Absent</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, { backgroundColor: '#64748B' }]}
                onPress={() => deleteSubject(i)}>
                <Text style={styles.white}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

function TasksScreen({ tasks, addTask, toggleTask, deleteTask }) {
  const [newTask, setNewTask] = useState('');

  const handleAdd = () => {
    const trimmed = newTask.trim();
    if (!trimmed) return;
    addTask(trimmed);
    setNewTask('');
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>My Tasks 📝</Text>

      <View style={styles.addRow}>
        <TextInput
          style={styles.input}
          placeholder="Add assignment or task..."
          value={newTask}
          onChangeText={setNewTask}
        />
        <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
          <Text style={styles.white}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {tasks.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.subText}>No tasks yet. Add one above!</Text>
        </View>
      ) : (
        tasks.map(task => (
          <View style={styles.taskCard} key={task.id}>
            <TouchableOpacity
              style={styles.taskLeft}
              onPress={() => toggleTask(task.id)}>
              <Ionicons
                name={task.done ? 'checkbox' : 'square-outline'}
                size={24}
                color={task.done ? '#16A34A' : '#64748B'}
              />
              <Text
                style={[
                  styles.taskText,
                  task.done && styles.taskTextDone,
                ]}>
                {task.title}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => deleteTask(task.id)}>
              <Ionicons name="trash-outline" size={22} color="#DC2626" />
            </TouchableOpacity>
          </View>
        ))
      )}
    </ScrollView>
  );
}

function ProfileScreen({ profile, saveProfile }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile.name);
  const [branch, setBranch] = useState(profile.branch);
  const [college, setCollege] = useState(profile.college);
  const [year, setYear] = useState(profile.year);

  useEffect(() => {
    setName(profile.name);
    setBranch(profile.branch);
    setCollege(profile.college);
    setYear(profile.year);
  }, [profile]);

  const handleSave = () => {
    saveProfile({
      name: name.trim() || 'Student',
      branch: branch.trim(),
      college: college.trim(),
      year: year.trim(),
    });
    setEditing(false);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Student Profile 👩‍🎓</Text>

      <View style={styles.card}>
        {editing ? (
          <>
            <Text style={styles.label}>Name</Text>
            <TextInput style={styles.profileInput} value={name} onChangeText={setName} />

            <Text style={styles.label}>Branch</Text>
            <TextInput style={styles.profileInput} value={branch} onChangeText={setBranch} />

            <Text style={styles.label}>College</Text>
            <TextInput style={styles.profileInput} value={college} onChangeText={setCollege} />

            <Text style={styles.label}>Passing Year</Text>
            <TextInput style={styles.profileInput} value={year} onChangeText={setYear} />

            <View style={styles.row}>
              <TouchableOpacity style={styles.button} onPress={handleSave}>
                <Text style={styles.white}>Save Profile</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, { backgroundColor: '#64748B' }]}
                onPress={() => setEditing(false)}>
                <Text style={styles.white}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <>
            <Text style={styles.title}>{profile.name}</Text>
            <Text style={styles.subText}>Email: {auth.currentUser?.email}</Text>
            <Text style={styles.subText}>Branch: {profile.branch}</Text>
            <Text style={styles.subText}>College: {profile.college}</Text>
            <Text style={styles.subText}>Passing Year: {profile.year}</Text>

            <TouchableOpacity
              style={[styles.button, { marginTop: 14, alignSelf: 'flex-start' }]}
              onPress={() => setEditing(true)}>
              <Text style={styles.white}>Edit Profile</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      <TouchableOpacity
        style={[
          styles.button,
          { backgroundColor: '#DC2626', alignItems: 'center', marginRight: 0 },
        ]}
        onPress={() => signOut(auth)}>
        <Text style={styles.white}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState(DEFAULT_SUBJECTS);
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [tasks, setTasks] = useState(DEFAULT_TASKS);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async currentUser => {
      setUser(currentUser);
      if (currentUser) {
        try {
          const userDocRef = doc(db, 'users', currentUser.uid);
          const docSnap = await getDoc(userDocRef);
          if (docSnap.exists()) {
            const data = docSnap.data();
            if (data.subjects) setSubjects(data.subjects);
            if (data.profile) setProfile(data.profile);
            if (data.tasks) setTasks(data.tasks);
          } else {
            await setDoc(userDocRef, {
              subjects: DEFAULT_SUBJECTS,
              profile: DEFAULT_PROFILE,
              tasks: DEFAULT_TASKS,
            });
          }
        } catch (error) {
          Alert.alert('Database Error', error.message);
        }
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const saveSubjects = async updated => {
    setSubjects(updated);
    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid), { subjects: updated }, { merge: true });
      } catch (error) {
        Alert.alert('Save Error', error.message);
      }
    }
  };

  const saveTasks = async updated => {
    setTasks(updated);
    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid), { tasks: updated }, { merge: true });
      } catch (error) {
        Alert.alert('Save Error', error.message);
      }
    }
  };

  const saveProfile = async updatedProfile => {
    setProfile(updatedProfile);
    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid), { profile: updatedProfile }, { merge: true });
        Alert.alert('Saved', 'Profile updated successfully!');
      } catch (error) {
        Alert.alert('Save Error', error.message);
      }
    }
  };

  const updateAttendance = (index, isPresent) => {
    const updated = subjects.map((x, j) =>
      j === index
        ? { ...x, present: isPresent ? x.present + 1 : x.present, total: x.total + 1 }
        : x
    );
    saveSubjects(updated);
  };

  const addSubject = name => {
    saveSubjects([...subjects, { name, present: 0, total: 0 }]);
  };

  const deleteSubject = index => {
    Alert.alert('Delete Subject', `Remove "${subjects[index].name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => saveSubjects(subjects.filter((_, j) => j !== index)),
      },
    ]);
  };

  const addTask = title => {
    const updated = [{ id: Date.now().toString(), title, done: false }, ...tasks];
    saveTasks(updated);
  };

  const toggleTask = id => {
    const updated = tasks.map(t => (t.id === id ? { ...t, done: !t.done } : t));
    saveTasks(updated);
  };

  const deleteTask = id => {
    saveTasks(tasks.filter(t => t.id !== id));
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerStyle: { backgroundColor: '#172554' },
          headerTintColor: 'white',
          tabBarActiveTintColor: '#2563EB',
          tabBarInactiveTintColor: '#64748B',
          tabBarStyle: { height: 65, paddingBottom: 8, paddingTop: 6 },
          tabBarIcon: ({ focused, color, size }) => {
            let iconName = 'home-outline';
            if (route.name === 'Home') {
              iconName = focused ? 'home' : 'home-outline';
            } else if (route.name === 'Attendance') {
              iconName = focused ? 'checkbox' : 'checkbox-outline';
            } else if (route.name === 'Tasks') {
              iconName = focused ? 'list' : 'list-outline';
            } else if (route.name === 'Profile') {
              iconName = focused ? 'person' : 'person-outline';
            }
            return <Ionicons name={iconName} size={size} color={color} />;
          },
        })}>
        <Tab.Screen name="Home">
          {props => (
            <HomeScreen
              {...props}
              subjects={subjects}
              profile={profile}
              tasks={tasks}
            />
          )}
        </Tab.Screen>
        <Tab.Screen name="Attendance">
          {props => (
            <AttendanceScreen
              {...props}
              subjects={subjects}
              updateAttendance={updateAttendance}
              addSubject={addSubject}
              deleteSubject={deleteSubject}
            />
          )}
        </Tab.Screen>
        <Tab.Screen name="Tasks">
          {props => (
            <TasksScreen
              {...props}
              tasks={tasks}
              addTask={addTask}
              toggleTask={toggleTask}
              deleteTask={deleteTask}
            />
          )}
        </Tab.Screen>
        <Tab.Screen name="Profile">
          {props => (
            <ProfileScreen
              {...props}
              profile={profile}
              saveProfile={saveProfile}
            />
          )}
        </Tab.Screen>
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#F1F5F9', padding: 20 },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
  },
  heading: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#172554',
    marginBottom: 15,
  },
  welcome: { fontSize: 17, marginBottom: 20, color: '#334155' },
  addRow: { flexDirection: 'row', marginBottom: 15 },
  input: {
    flex: 1,
    backgroundColor: 'white',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  profileInput: {
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 4,
  },
  addBtn: {
    backgroundColor: '#172554',
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: 10,
  },
  card: {
    backgroundColor: 'white',
    padding: 18,
    borderRadius: 15,
    marginBottom: 15,
  },
  taskCard: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  taskLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  taskText: {
    fontSize: 16,
    color: '#1E293B',
    marginLeft: 10,
    flexShrink: 1,
  },
  taskTextDone: {
    textDecorationLine: 'line-through',
    color: '#94A3B8',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#172554',
  },
  badge: {
    fontSize: 14,
    fontWeight: 'bold',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: 'hidden',
  },
  subText: { fontSize: 14, color: '#475569', marginBottom: 4 },
  statusText: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  percentage: {
    fontSize: 45,
    fontWeight: 'bold',
    marginVertical: 8,
  },
  button: {
    backgroundColor: '#2563EB',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 9,
    marginRight: 8,
  },
  white: { color: 'white', fontWeight: 'bold' },
  row: { flexDirection: 'row', marginTop: 12 },
});
