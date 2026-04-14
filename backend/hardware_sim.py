import time
import logging
import random

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger("Hardware")

class HardwareController:
    def __init__(self):
        self.state = {
            "relay": "OFF",           # Main Conveyor Relay
            "solenoid_valve": "OFF",  # For processing flow
            "heater": "OFF",          # Heating unit
            "dye_tank": "OFF",        # Final processing stage
            "alarm": "OFF",           # Alert Hub
            "system": "READY",
            "sensors": {
                "line_speed": 0.0,    # m/min
                "vibration": 0.0,     # Hz
                "temperature": 24.5   # Celsius
            }
        }
        self.history = []

    def update_sensors(self):
        """Simulates live sensor data drift based on machine state."""
        if self.state["relay"] == "ON":
            self.state["sensors"]["line_speed"] = round(random.uniform(18.5, 22.0), 2)
            self.state["sensors"]["vibration"] = round(random.uniform(5.5, 12.0), 2)
        else:
            self.state["sensors"]["line_speed"] = 0.0
            self.state["sensors"]["vibration"] = round(random.uniform(0.1, 0.5), 2)
        
        self.state["sensors"]["temperature"] = round(24.5 + random.uniform(-0.5, 2.0), 1)

    def handle_prediction(self, label):
        """Automated logic based on AI prediction signal flow."""
        event = f"Signal Decision: {label.upper()} -> "
        
        if label == "good":
            # FLOW: RELAY -> [SOLENOID VALVE + HEATER] -> DYE TANK
            self.state["relay"] = "ON"
            self.state["solenoid_valve"] = "ON"
            self.state["heater"] = "ON"
            self.state["dye_tank"] = "ON"
            self.state["alarm"] = "OFF"
            event += "Processing Flow ACTIVE (Relay, Valve, Heater, Dye Tank ON)."
            
        elif label == "repair":
            self.state["relay"] = "ON"
            self.state["solenoid_valve"] = "ON"
            self.state["heater"] = "OFF"
            self.state["dye_tank"] = "OFF"
            self.state["alarm"] = "OFF"
            event += "Repair Mode: Valve marking spot for offline fix."
            
        elif label == "reject":
            # STOP EVERYTHING: E-STOP
            self.state["relay"] = "OFF"
            self.state["solenoid_valve"] = "OFF"
            self.state["heater"] = "OFF"
            self.state["dye_tank"] = "OFF"
            self.state["alarm"] = "ON"
            event += "REJECTED: SYSTEM E-STOP. Alarm ON."
            
        self.update_sensors()
        self.log_event(event)
        return self.state

    def log_event(self, message):
        entry = {
            "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
            "message": message,
            "state": self.state.copy()
        }
        self.history.append(entry)
        logger.info(message)

    def get_status(self):
        self.update_sensors() # Refresh sensors on every status check
        return self.state

    def get_history(self):
        return self.history[-20:]

# Singleton instance for the system
hardware = HardwareController()
