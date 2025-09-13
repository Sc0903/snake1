import React, { useState, useEffect, useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const CELL_SIZE = 20;
const GRID_SIZE = 15;

type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";

interface Point {
  x: number;
  y: number;
}

export default function App() {
  const [snake, setSnake] = useState<Point[]>([{ x: 5, y: 5 }]);
  const [food, setFood] = useState<Point>({ x: 10, y: 10 });
  const directionRef = useRef<Direction>("RIGHT");
  const snakeRef = useRef<Point[]>(snake);
  const foodRef = useRef<Point>(food);

  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [speed, setSpeed] = useState(200);

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const backgroundAnim = useRef(new Animated.Value(0)).current;

  // Animación de pulso de la comida
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const animateBackground = (toValue: number) => {
    Animated.timing(backgroundAnim, {
      toValue,
      duration: 400,
      useNativeDriver: false,
    }).start();
  };

  const animatePulse = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.4, duration: 400, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 400, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
      ])
    ).start();
  };

  const randomFood = (snakeBody: Point[]): Point => {
    let newFood: Point;
    do {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
    } while (snakeBody.some((seg) => seg.x === newFood.x && seg.y === newFood.y));
    return newFood;
  };

  useEffect(() => {
    const loadHighScore = async () => {
      try {
        const saved = await AsyncStorage.getItem("HIGH_SCORE");
        if (saved) setHighScore(parseInt(saved, 10));
      } catch (e) {
        console.log("Error cargando highscore", e);
      }
    };
    loadHighScore();
    animatePulse();
  }, []);

  useEffect(() => {
    if (!isGameOver) {
      intervalRef.current = setInterval(moveSnake, speed);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [speed, isGameOver]);

  const moveSnake = () => {
    const currentSnake = snakeRef.current;
    const head: Point = { ...currentSnake[0] };
    const dir = directionRef.current;

    if (dir === "UP") head.y -= 1;
    if (dir === "DOWN") head.y += 1;
    if (dir === "LEFT") head.x -= 1;
    if (dir === "RIGHT") head.x += 1;

    if (
      head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE ||
      currentSnake.some(seg => seg.x === head.x && seg.y === head.y)
    ) {
      endGame();
      return;
    }

    let newSnake = [head, ...currentSnake];
    let ateFood = false;

    if (head.x === foodRef.current.x && head.y === foodRef.current.y) {
      ateFood = true;
      setScore(s => s + 1);
    } else {
      newSnake.pop();
    }

    snakeRef.current = newSnake;
    setSnake(newSnake);

    if (ateFood) {
      const newFood = randomFood(newSnake);
      foodRef.current = newFood;
      setFood(newFood);

      setSpeed(prev => Math.max(50, prev - 10));

      setIsDark(prev => {
        const newDark = !prev;
        animateBackground(newDark ? 1 : 0);
        return newDark;
      });
    }
  };

  const endGame = async () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setIsGameOver(true);

    if (score > highScore) {
      setHighScore(score);
      try {
        await AsyncStorage.setItem("HIGH_SCORE", score.toString());
      } catch (e) {
        console.log("Error guardando highscore", e);
      }
    }
  };

  const resetGame = () => {
    const initialSnake = [{ x: 5, y: 5 }];
    snakeRef.current = initialSnake;
    const newFood = randomFood(initialSnake);
    foodRef.current = newFood;

    setSnake(initialSnake);
    setFood(newFood);
    directionRef.current = "RIGHT";
    setScore(0);
    setIsGameOver(false);
    setSpeed(200);
    setIsDark(false);
    animateBackground(0);
  };

  const changeDirection = (newDir: Direction) => {
    const dir = directionRef.current;
    if ((dir === "UP" && newDir === "DOWN") || (dir === "DOWN" && newDir === "UP") ||
        (dir === "LEFT" && newDir === "RIGHT") || (dir === "RIGHT" && newDir === "LEFT")) {
      return;
    }
    directionRef.current = newDir;
  };

  const bgColor = backgroundAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["#eee", "#222"],
  });

  const gridColor = backgroundAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["#fff", "#333"],
  });

  const scoreColor = backgroundAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["#222", "#fff"],
  });

  return (
    <Animated.View style={[styles.container, { backgroundColor: bgColor }]}>
      <Animated.Text style={[styles.score, { color: scoreColor }]}>Puntaje: {score}</Animated.Text>
      <Animated.Text style={[styles.score, { color: scoreColor }]}>Mejor: {highScore}</Animated.Text>

      <Animated.View
        style={{
          width: GRID_SIZE * CELL_SIZE,
          height: GRID_SIZE * CELL_SIZE,
          backgroundColor: gridColor,
          borderWidth: 2,
          borderColor: "#000",
          borderRadius: 8,
        }}
      >
        {snake.map((seg, index) => (
          <View
            key={index}
            style={{
              position: "absolute",
              width: CELL_SIZE,
              height: CELL_SIZE,
              left: seg.x * CELL_SIZE,
              top: seg.y * CELL_SIZE,
              backgroundColor: index === 0 ? "lime" : "green",
              borderRadius: 4,
              borderWidth: 1,
              borderColor: "#0a0",
              shadowColor: "#000",
              shadowOffset: { width: 1, height: 1 },
              shadowOpacity: index === 0 ? 0.8 : 0.5,
              shadowRadius: index === 0 ? 4 : 2,
            }}
          />
        ))}
        <Animated.View
          style={{
            position: "absolute",
            width: CELL_SIZE,
            height: CELL_SIZE,
            left: food.x * CELL_SIZE,
            top: food.y * CELL_SIZE,
            backgroundColor: "red",
            borderRadius: CELL_SIZE / 2,
            shadowColor: "red",
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.8,
            shadowRadius: 6,
            transform: [{ scale: pulseAnim }],
          }}
        />
      </Animated.View>

      {isGameOver && (
        <TouchableOpacity style={styles.button} onPress={resetGame}>
          <Text style={styles.buttonText}>🔄 Reiniciar</Text>
        </TouchableOpacity>
      )}

      <View style={styles.controls}>
        <TouchableOpacity style={styles.controlButton} onPress={() => changeDirection("UP")}>
          <Text style={styles.controlText}>⬆️</Text>
        </TouchableOpacity>
        <View style={{ flexDirection: "row" }}>
          <TouchableOpacity style={styles.controlButton} onPress={() => changeDirection("LEFT")}>
            <Text style={styles.controlText}>⬅️</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.controlButton} onPress={() => changeDirection("DOWN")}>
            <Text style={styles.controlText}>⬇️</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.controlButton} onPress={() => changeDirection("RIGHT")}>
            <Text style={styles.controlText}>➡️</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center" },
  score: { fontSize: 20, margin: 5, fontWeight: "bold" },
  controls: { marginTop: 20, alignItems: "center" },
  controlButton: {
    margin: 5,
    padding: 15,
    backgroundColor: "#555",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  controlText: { fontSize: 28, color: "#fff" },
  button: {
    marginTop: 15,
    padding: 10,
    backgroundColor: "#1e90ff",
    borderRadius: 8,
  },
  buttonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
});
