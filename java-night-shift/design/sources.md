# Rule sources — Java SE 21

Publisher: Oracle. The Java Language Specification, Java SE 21 Edition, and the JDK 21 API.
https://docs.oracle.com/javase/specs/jls/se21/html/index.html

| Rule id | JLS 21 | Rule used by the line | What the robot does |
|---|---|---|---|
| array-bounds | 10.4, 15.10.4 | Valid indices are 0..length-1; any other index throws ArrayIndexOutOfBoundsException | The arm reaches past the last bay and hits the line end; the shift halts at that line |
| int-division | 15.17.2, 15.17.3 | int / int truncates toward zero; % keeps the dividend's sign | Splitting a load into crates leaves the remainder on the belt |
| int-overflow | 4.2.2 | int arithmetic wraps silently at 2^31 | A weight counter wraps negative and the scale accepts an overload |
| pass-by-value | 15.12.4.5, 8.4.1 | Arguments are copied; an array argument copies the reference | A method can repack the caller's crates but reassigning its parameter changes nothing upstream |
| string-equality | 15.21.3, 3.10.5, JDK 21 String.equals | == compares references; literals are interned, labels built at run time are new objects | A label check with == routes runtime-printed labels to the reject chute; equals routes them correctly |
| null-deref | 15.12.4.4, 15.11.1 | Using a null reference throws NullPointerException | The arm closes on an empty slot and the line stops |
| static-field | 8.3.1.1 | A static field is one variable shared by all instances | Every robot shares one counter; one robot's increment changes all of them |
| records | 8.10 | Record components are final; accessors return them | A crate record cannot be relabelled; a new crate must be made |
| sealed-switch | 8.1.1.2, 14.11.1, JEP 441 | A switch over a sealed interface with patterns must be exhaustive | Missing a crate kind fails to compile at the switch, before the shift runs |
| infinite-loop | 14.12, 14.14 | A loop whose condition never becomes false never ends | The step budget runs out and the conveyor stalls |
